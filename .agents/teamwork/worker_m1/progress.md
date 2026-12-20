# Progress — Milestone M1

Last visited: 2026-10-02T04:33:00Z
Status: In Progress - Investigating existing codebase and specifications

## Checklist
- [ ] Read references: PRD §8.1, PROJECT.md M1, explorer reports
- [ ] Inspect existing `ProductPrice.php`, `SetVariantPriceDTO.php`, `SetVariantPriceAction.php`, `AdminVariantPriceController.php`, `AdminProductVariantController.php`, and `resources/views/pages/master-product/_variant-management.blade.php`
- [ ] Create additive database migration for `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool` on `product_prices`
- [ ] Run migration `php artisan migrate`
- [ ] Update `ProductPrice` model (casts, fillables, `getMarginAttribute()`)
- [ ] Implement `ValidatePoolConstraintsAction`
- [ ] Implement `ValidateCommissionRulePoolCeilingAction`
- [ ] Update `SetVariantPriceDTO` and `SetVariantPriceAction`
- [ ] Update `AdminVariantPriceController::store` with pool validations & warnings
- [ ] Create `ProductPricePoolApiController` and register route `PUT /api/admin/product-prices/{priceId}/pools`
- [ ] Update Admin UI (`resources/views/pages/master-product/_variant-management.blade.php`) and drawer hydration (`AdminProductVariantController::show`)
- [ ] Ensure Spatie ActivityLog logs pool changes
- [ ] Write Unit Tests: `ValidatePoolConstraintsActionTest`, `ValidateCommissionRulePoolCeilingActionTest`
- [ ] Write Feature Tests: `tests/Feature/Admin/ProductPricePoolTest.php`
- [ ] Run all tests and verify 100% green
- [ ] Update BRIEFING.md and write `handoff.md`
- [ ] Notify parent agent
