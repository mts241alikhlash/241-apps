-- CreateEnum
CREATE TYPE "TransferConfirmationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CashierDepositStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'RECEIVED', 'REJECTED');

-- CreateTable
CREATE TABLE "transfer_confirmations" (
    "id" UUID NOT NULL,
    "confirmation_number" VARCHAR(30) NOT NULL,
    "payer_user_id" UUID NOT NULL,
    "target_cash_account_id" UUID NOT NULL,
    "transfer_date" DATE NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "proof_file_id" UUID NOT NULL,
    "note" TEXT,
    "status" "TransferConfirmationStatus" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMP(3),
    "student_payment_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transfer_confirmations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfer_confirmation_items" (
    "id" UUID NOT NULL,
    "confirmation_id" UUID NOT NULL,
    "bill_id" UUID NOT NULL,
    "bill_item_id" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transfer_confirmation_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cashier_deposits" (
    "id" UUID NOT NULL,
    "deposit_number" VARCHAR(30) NOT NULL,
    "deposit_date" DATE NOT NULL,
    "submitted_by" UUID NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "received_by" UUID,
    "received_at" TIMESTAMP(3),
    "total_amount" DECIMAL(15,2) NOT NULL,
    "status" "CashierDepositStatus" NOT NULL DEFAULT 'DRAFT',
    "note" TEXT,
    "rejection_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cashier_deposits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cashier_deposit_items" (
    "id" UUID NOT NULL,
    "deposit_id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cashier_deposit_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transfer_confirmations_confirmation_number_key" ON "transfer_confirmations"("confirmation_number");

-- CreateIndex
CREATE UNIQUE INDEX "transfer_confirmations_student_payment_id_key" ON "transfer_confirmations"("student_payment_id");

-- CreateIndex
CREATE INDEX "transfer_confirmations_payer_user_id_status_idx" ON "transfer_confirmations"("payer_user_id", "status");

-- CreateIndex
CREATE INDEX "transfer_confirmations_status_created_at_idx" ON "transfer_confirmations"("status", "created_at");

-- CreateIndex
CREATE INDEX "transfer_confirmations_target_cash_account_id_idx" ON "transfer_confirmations"("target_cash_account_id");

-- CreateIndex
CREATE INDEX "transfer_confirmations_proof_file_id_idx" ON "transfer_confirmations"("proof_file_id");

-- CreateIndex
CREATE INDEX "transfer_confirmation_items_bill_id_idx" ON "transfer_confirmation_items"("bill_id");

-- CreateIndex
CREATE INDEX "transfer_confirmation_items_bill_item_id_idx" ON "transfer_confirmation_items"("bill_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "transfer_confirmation_items_confirmation_id_bill_item_id_key" ON "transfer_confirmation_items"("confirmation_id", "bill_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposits_deposit_number_key" ON "cashier_deposits"("deposit_number");

-- CreateIndex
CREATE INDEX "cashier_deposits_status_deposit_date_idx" ON "cashier_deposits"("status", "deposit_date");

-- CreateIndex
CREATE INDEX "cashier_deposits_submitted_by_status_idx" ON "cashier_deposits"("submitted_by", "status");

-- CreateIndex
CREATE INDEX "cashier_deposit_items_deposit_id_idx" ON "cashier_deposit_items"("deposit_id");

-- CreateIndex
CREATE INDEX "cashier_deposit_items_payment_id_idx" ON "cashier_deposit_items"("payment_id");

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposit_items_deposit_id_payment_id_key" ON "cashier_deposit_items"("deposit_id", "payment_id");

-- CreateIndex
CREATE UNIQUE INDEX "cashier_deposit_items_active_payment_key" ON "cashier_deposit_items"("payment_id") WHERE ("is_active" = true);

-- AddForeignKey
ALTER TABLE "transfer_confirmations" ADD CONSTRAINT "transfer_confirmations_target_cash_account_id_fkey" FOREIGN KEY ("target_cash_account_id") REFERENCES "cash_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_confirmations" ADD CONSTRAINT "transfer_confirmations_proof_file_id_fkey" FOREIGN KEY ("proof_file_id") REFERENCES "finance_proof_files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_confirmations" ADD CONSTRAINT "transfer_confirmations_student_payment_id_fkey" FOREIGN KEY ("student_payment_id") REFERENCES "student_payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_confirmation_items" ADD CONSTRAINT "transfer_confirmation_items_confirmation_id_fkey" FOREIGN KEY ("confirmation_id") REFERENCES "transfer_confirmations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_confirmation_items" ADD CONSTRAINT "transfer_confirmation_items_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "student_bills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_confirmation_items" ADD CONSTRAINT "transfer_confirmation_items_bill_item_id_fkey" FOREIGN KEY ("bill_item_id") REFERENCES "student_bill_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cashier_deposit_items" ADD CONSTRAINT "cashier_deposit_items_deposit_id_fkey" FOREIGN KEY ("deposit_id") REFERENCES "cashier_deposits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cashier_deposit_items" ADD CONSTRAINT "cashier_deposit_items_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "student_payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
