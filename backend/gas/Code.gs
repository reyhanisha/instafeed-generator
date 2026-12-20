/**
 * IG Memory Studio — Google Apps Script (GAS + Drive) Cloud Sync Backend
 * Gratis permanen, tanpa hosting berbayar, mendukung rename Username IG + PIN rahasia.
 */

var ROOT_FOLDER_NAME = 'IG_Memory_Studio_Sync';
var ACCOUNTS_FILE_NAME = 'accounts.json';

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function normalizeIgUsername(raw) {
  return String(raw || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 30);
}

function sha256Hex(input) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    input,
    Utilities.Charset.UTF_8
  );
  return bytes
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? '0' + v : v;
    })
    .join('');
}

function getOrCreateFolder(parent, name) {
  var it = parent.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parent.createFolder(name);
}

function getRootFolder() {
  var it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function readJsonFile(folder, fileName, fallback) {
  var it = folder.getFilesByName(fileName);
  if (!it.hasNext()) return fallback;
  try {
    var text = it.next().getBlob().getDataAsString('UTF-8');
    return text ? JSON.parse(text) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJsonFile(folder, fileName, data) {
  var json = JSON.stringify(data);
  var it = folder.getFilesByName(fileName);
  if (it.hasNext()) {
    it.next().setContent(json);
  } else {
    folder.createFile(fileName, json, MimeType.PLAIN_TEXT);
  }
}

function findAccountByUsername(accounts, igUsername) {
  var ids = Object.keys(accounts);
  for (var i = 0; i < ids.length; i += 1) {
    if (accounts[ids[i]].igUsername === igUsername) {
      return accounts[ids[i]];
    }
  }
  return null;
}

function verifyPin(account, pin) {
  if (!account || !pin) return false;
  var expected = sha256Hex(account.salt + ':' + String(pin));
  return expected === account.pinHash;
}

function getAccountFolder(rootFolder, accountId) {
  return getOrCreateFolder(rootFolder, 'acc_' + accountId);
}

function extractFolderIdFromInput(raw) {
  var text = String(raw || '').trim();
  if (!text) return '';
  var matchFolder = text.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (matchFolder && matchFolder[1]) return matchFolder[1];
  var matchParam = text.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (matchParam && matchParam[1]) return matchParam[1];
  return text.replace(/[^a-zA-Z0-9_-]/g, '');
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'IG Memory Studio GAS Sync',
    version: 1,
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonResponse({ ok: false, error: 'Server sibuk, coba lagi sebentar.' });
  }

  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var action = body.action || '';
    var igUsername = normalizeIgUsername(body.igUsername);
    var pin = String(body.pin || '').trim();

    if (!igUsername || igUsername.length < 2) {
      return jsonResponse({ ok: false, error: 'Username IG tidak valid (min. 2 karakter).' });
    }
    if (!pin || pin.length < 4) {
      return jsonResponse({ ok: false, error: 'PIN rahasia minimal 4 karakter.' });
    }

    var rootFolder = getRootFolder();
    var accounts = readJsonFile(rootFolder, ACCOUNTS_FILE_NAME, {});
    var account = findAccountByUsername(accounts, igUsername);

    if (action === 'connect') {
      var mode = 'connected';
      if (!account) {
        var accountId = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
        var salt = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
        account = {
          accountId: accountId,
          igUsername: igUsername,
          salt: salt,
          pinHash: sha256Hex(salt + ':' + pin),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        accounts[accountId] = account;
        writeJsonFile(rootFolder, ACCOUNTS_FILE_NAME, accounts);
        mode = 'created';
      } else if (!verifyPin(account, pin)) {
        return jsonResponse({ ok: false, error: 'PIN salah untuk @' + igUsername });
      }

      var accFolder = getAccountFolder(rootFolder, account.accountId);
      var themes = readJsonFile(accFolder, 'themes.json', []);
      var prompts = readJsonFile(accFolder, 'prompts.json', []);
      var blobsIndex = readJsonFile(accFolder, 'blobs_index.json', { assets: [], fonts: [] });

      return jsonResponse({
        ok: true,
        mode: mode,
        igUsername: account.igUsername,
        stats: {
          themes: themes.length,
          prompts: prompts.length,
          assets: (blobsIndex.assets || []).length,
          fonts: (blobsIndex.fonts || []).length,
        },
      });
    }

    if (!account) {
      return jsonResponse({ ok: false, error: 'Akun @' + igUsername + ' belum terdaftar.' });
    }
    if (!verifyPin(account, pin)) {
      return jsonResponse({ ok: false, error: 'PIN salah untuk @' + igUsername });
    }

    var folder = getAccountFolder(rootFolder, account.accountId);

    if (action === 'rename_username') {
      var newUsername = normalizeIgUsername(body.newIgUsername);
      if (!newUsername || newUsername.length < 2) {
        return jsonResponse({ ok: false, error: 'Username IG baru tidak valid.' });
      }
      if (newUsername === account.igUsername) {
        return jsonResponse({ ok: true, igUsername: newUsername });
      }
      var conflict = findAccountByUsername(accounts, newUsername);
      if (conflict && conflict.accountId !== account.accountId) {
        return jsonResponse({
          ok: false,
          error: 'Username @' + newUsername + ' sudah dipakai akun lain.',
        });
      }
      account.igUsername = newUsername;
      account.updatedAt = Date.now();
      accounts[account.accountId] = account;
      writeJsonFile(rootFolder, ACCOUNTS_FILE_NAME, accounts);

      return jsonResponse({ ok: true, igUsername: newUsername });
    }

    if (action === 'pull_manifest') {
      var manifestThemes = readJsonFile(folder, 'themes.json', []);
      var manifestPrompts = readJsonFile(folder, 'prompts.json', []);
      var manifestBlobs = readJsonFile(folder, 'blobs_index.json', { assets: [], fonts: [] });

      return jsonResponse({
        ok: true,
        themes: manifestThemes,
        prompts: manifestPrompts,
        assetsMeta: manifestBlobs.assets || [],
        fontsMeta: manifestBlobs.fonts || [],
        updatedAt: Date.now(),
      });
    }

    if (action === 'push_metadata') {
      var existingThemes = readJsonFile(folder, 'themes.json', []);
      var themeMap = {};
      for (var tIdx = 0; tIdx < existingThemes.length; tIdx += 1) {
        themeMap[existingThemes[tIdx].id] = existingThemes[tIdx];
      }
      var incomingThemes = Array.isArray(body.themes) ? body.themes : [];
      for (var it = 0; it < incomingThemes.length; it += 1) {
        var incT = incomingThemes[it];
        if (!incT || !incT.id || !incT.code) continue;
        var prevT = themeMap[incT.id];
        if (!prevT || (incT.createdAt || 0) >= (prevT.createdAt || 0)) {
          themeMap[incT.id] = incT;
        }
      }
      var mergedThemes = Object.keys(themeMap).map(function (k) {
        return themeMap[k];
      });
      writeJsonFile(folder, 'themes.json', mergedThemes);

      var existingPrompts = readJsonFile(folder, 'prompts.json', []);
      var promptMap = {};
      for (var pIdx = 0; pIdx < existingPrompts.length; pIdx += 1) {
        promptMap[existingPrompts[pIdx].syncKey] = existingPrompts[pIdx];
      }
      var incomingPrompts = Array.isArray(body.prompts) ? body.prompts : [];
      for (var ip = 0; ip < incomingPrompts.length; ip += 1) {
        var incP = incomingPrompts[ip];
        if (!incP || !incP.syncKey) continue;
        var prevP = promptMap[incP.syncKey];
        if (!prevP || (incP.updatedAt || 0) >= (prevP.updatedAt || 0)) {
          promptMap[incP.syncKey] = incP;
        }
      }
      var mergedPrompts = Object.keys(promptMap).map(function (k) {
        return promptMap[k];
      });
      writeJsonFile(folder, 'prompts.json', mergedPrompts);

      return jsonResponse({
        ok: true,
        themesCount: mergedThemes.length,
        promptsCount: mergedPrompts.length,
      });
    }

    if (action === 'put_blob') {
      var kind = body.kind === 'font' ? 'font' : 'asset';
      var meta = body.meta || {};
      var dataBase64 = String(body.dataBase64 || '');
      if (!meta.id || !dataBase64) {
        return jsonResponse({ ok: false, error: 'Data blob atau ID kosong.' });
      }

      var subFolder = getOrCreateFolder(folder, kind === 'font' ? 'fonts' : 'assets');
      var fileName = kind + '_' + meta.id + '.b64';
      var existingFiles = subFolder.getFilesByName(fileName);
      if (existingFiles.hasNext()) {
        existingFiles.next().setContent(dataBase64);
      } else {
        subFolder.createFile(fileName, dataBase64, MimeType.PLAIN_TEXT);
      }

      var index = readJsonFile(folder, 'blobs_index.json', { assets: [], fonts: [] });
      var listKey = kind === 'font' ? 'fonts' : 'assets';
      var list = Array.isArray(index[listKey]) ? index[listKey] : [];
      var filtered = list.filter(function (item) {
        return item.id !== meta.id;
      });
      filtered.push(meta);
      index[listKey] = filtered;
      writeJsonFile(folder, 'blobs_index.json', index);

      return jsonResponse({ ok: true, id: meta.id });
    }

    if (action === 'get_blob') {
      var getKind = body.kind === 'font' ? 'font' : 'asset';
      var targetId = String(body.id || '');
      var targetFolder = getOrCreateFolder(folder, getKind === 'font' ? 'fonts' : 'assets');
      var targetFileName = getKind + '_' + targetId + '.b64';
      var itFile = targetFolder.getFilesByName(targetFileName);
      if (!itFile.hasNext()) {
        return jsonResponse({ ok: false, error: 'File blob tidak ditemukan: ' + targetId });
      }
      var content = itFile.next().getBlob().getDataAsString('UTF-8');
      return jsonResponse({ ok: true, id: targetId, dataBase64: content });
    }

    if (action === 'list_drive_folder') {
      var cleanFolderId = extractFolderIdFromInput(body.folderId);
      if (!cleanFolderId || cleanFolderId.length < 10) {
        return jsonResponse({ ok: false, error: 'Link atau ID Folder Drive tidak valid.' });
      }
      var targetDriveFolder = DriveApp.getFolderById(cleanFolderId);
      var subfolders = [];
      var sfIt = targetDriveFolder.getFolders();
      while (sfIt.hasNext() && subfolders.length < 40) {
        var sf = sfIt.next();
        subfolders.push({ id: sf.getId(), name: sf.getName() });
      }
      subfolders.sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });

      var files = [];
      var fIt = targetDriveFolder.getFiles();
      while (fIt.hasNext() && files.length < 100) {
        var f = fIt.next();
        var mime = String(f.getMimeType() || '');
        var isImage = mime.indexOf('image/') === 0;
        var isVideo = mime.indexOf('video/') === 0;
        if (!isImage && !isVideo) continue;
        var fId = f.getId();
        files.push({
          id: fId,
          name: f.getName(),
          kind: isVideo ? 'video' : 'image',
          mimeType: mime,
          size: f.getSize(),
          modifiedTime: f.getLastUpdated().getTime(),
          thumbnailUrl: 'https://drive.google.com/thumbnail?id=' + fId + '&sz=w400',
        });
      }
      files.sort(function (a, b) {
        return b.modifiedTime - a.modifiedTime;
      });

      return jsonResponse({
        ok: true,
        folderId: cleanFolderId,
        folderName: targetDriveFolder.getName(),
        subfolders: subfolders,
        files: files,
      });
    }

    if (action === 'get_drive_thumb') {
      var thumbFileId = String(body.fileId || '').trim();
      if (!thumbFileId) {
        return jsonResponse({ ok: false, error: 'ID file kosong.' });
      }
      var thumbFile = DriveApp.getFileById(thumbFileId);
      var thumbBlob = null;
      try {
        thumbBlob = thumbFile.getThumbnail();
      } catch (eThumb) {
        thumbBlob = null;
      }
      if (!thumbBlob) {
        if (thumbFile.getSize() <= 2 * 1024 * 1024) {
          thumbBlob = thumbFile.getBlob();
        } else {
          return jsonResponse({ ok: false, error: 'Thumbnail tidak tersedia' });
        }
      }
      return jsonResponse({
        ok: true,
        id: thumbFileId,
        mimeType: thumbBlob.getContentType() || 'image/png',
        dataBase64: Utilities.base64Encode(thumbBlob.getBytes()),
      });
    }

    if (action === 'download_drive_file') {
      var dlFileId = String(body.fileId || '').trim();
      if (!dlFileId) {
        return jsonResponse({ ok: false, error: 'ID file kosong.' });
      }
      var dlFile = DriveApp.getFileById(dlFileId);
      var dlMime = String(dlFile.getMimeType() || '');
      if (dlMime.indexOf('image/') !== 0 && dlMime.indexOf('video/') !== 0) {
        return jsonResponse({
          ok: false,
          error: 'File bukan berupa gambar atau video (' + dlMime + ').',
        });
      }
      var dlSize = dlFile.getSize();
      if (dlSize > 25 * 1024 * 1024) {
        return jsonResponse({
          ok: false,
          tooLarge: true,
          downloadUrl: 'https://drive.google.com/uc?export=download&id=' + dlFileId,
          error:
            'Ukuran file melebihi 25 MB. Gunakan tombol unduh langsung dari Drive lalu import lokal.',
        });
      }
      var dlBlob = dlFile.getBlob();
      return jsonResponse({
        ok: true,
        id: dlFileId,
        name: dlFile.getName(),
        mimeType: dlMime,
        size: dlSize,
        dataBase64: Utilities.base64Encode(dlBlob.getBytes()),
      });
    }

    return jsonResponse({ ok: false, error: 'Aksi tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  } finally {
    lock.releaseLock();
  }
}
