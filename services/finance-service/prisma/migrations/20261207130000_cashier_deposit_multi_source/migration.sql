-- CreateEnum
CREATE TYPE "CashierDepositSourceType" AS ENUM ('BILL_PAYMENT', 'SAVINGS_DEPOSIT', 'CASH_INFLOW');

-- DropIndex
DROP INDEX "cashier_deposit_items_active_payment_key";

-- AlterTable
ALTER TABLE "cashier_deposit_items" ADD COLUMN     "cash_transaction_id" UUID,
ADD COLUMN     "savings_transaction_id" UUID,
ADD COLUMN     "source_type" "CashierDepositSourceType" NOT NULL DEFAULT 'BILL_PAYMENT',
ALTER COLUMN "payment_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "cashier_deposit_items_savings_transaction_id_idx" ON "cashier_deposit_items"("savings_transaction_id");

-- CreateIndex
CREATE INDEX "cashier_deposit_items_cash_transaction_id_idx" ON "cashier_deposit_items"("cash_transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposit_items_deposit_id_savings_transaction_id_key" ON "cashier_deposit_items"("deposit_id", "savings_transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposit_items_deposit_id_cash_transaction_id_key" ON "cashier_deposit_items"("deposit_id", "cash_transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposit_items_active_payment_key" ON "cashier_deposit_items"("payment_id") WHERE ("is_active" = true AND "payment_id" IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposit_items_active_savings_key" ON "cashier_deposit_items"("savings_transaction_id") WHERE ("is_active" = true AND "savings_transaction_id" IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposit_items_active_cash_tx_key" ON "cashier_deposit_items"("cash_transaction_id") WHERE ("is_active" = true AND "cash_transaction_id" IS NOT NULL);

-- AddForeignKey
ALTER TABLE "cashier_deposit_items" ADD CONSTRAINT "cashier_deposit_items_savings_transaction_id_fkey" FOREIGN KEY ("savings_transaction_id") REFERENCES "student_savings_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cashier_deposit_items" ADD CONSTRAINT "cashier_deposit_items_cash_transaction_id_fkey" FOREIGN KEY ("cash_transaction_id") REFERENCES "cash_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "cashier_deposit_items" ADD CONSTRAINT "cashier_deposit_items_exactly_one_source_chk" CHECK (
  ("source_type" = 'BILL_PAYMENT' AND "payment_id" IS NOT NULL AND "savings_transaction_id" IS NULL AND "cash_transaction_id" IS NULL)
  OR ("source_type" = 'SAVINGS_DEPOSIT' AND "payment_id" IS NULL AND "savings_transaction_id" IS NOT NULL AND "cash_transaction_id" IS NULL)
  OR ("source_type" = 'CASH_INFLOW' AND "payment_id" IS NULL AND "savings_transaction_id" IS NULL AND "cash_transaction_id" IS NOT NULL)
);
