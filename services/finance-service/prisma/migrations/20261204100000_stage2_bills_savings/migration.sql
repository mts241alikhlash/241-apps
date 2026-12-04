-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'SEMESTER', 'ONE_TIME');

-- CreateEnum
CREATE TYPE "PayerKind" AS ENUM ('APPLICANT', 'STUDENT');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT');

-- CreateEnum
CREATE TYPE "BillStatus" AS ENUM ('OPEN', 'PARTIAL', 'PAID', 'WAIVED', 'WRITTEN_OFF', 'VOIDED');

-- CreateEnum
CREATE TYPE "BillAdjustmentKind" AS ENUM ('WAIVER', 'WRITEOFF');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'TRANSFER');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('POSTED', 'VOIDED');

-- CreateEnum
CREATE TYPE "SavingsTxType" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'OPENING_BALANCE');

-- CreateEnum
CREATE TYPE "SavingsTxStatus" AS ENUM ('POSTED', 'VOIDED');

-- CreateTable
CREATE TABLE "fee_types" (
    "id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "fund_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "receivable_coa_id" UUID NOT NULL,
    "revenue_coa_id" UUID NOT NULL,
    "billing_cycle" "BillingCycle" NOT NULL,
    "default_amount" DECIMAL(15,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fee_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_packages" (
    "id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "max_installment_semesters" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fee_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_package_items" (
    "id" UUID NOT NULL,
    "fee_package_id" UUID NOT NULL,
    "fee_type_id" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fee_package_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_fee_concessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "fee_type_id" UUID NOT NULL,
    "discount_type" "DiscountType" NOT NULL,
    "discount_value" DECIMAL(15,2) NOT NULL,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "reason" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "approved_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_fee_concessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_bills" (
    "id" UUID NOT NULL,
    "bill_number" VARCHAR(30) NOT NULL,
    "payer_user_id" UUID NOT NULL,
    "payer_kind" "PayerKind" NOT NULL,
    "payer_name_snapshot" VARCHAR(150) NOT NULL,
    "payer_code_snapshot" VARCHAR(60) NOT NULL,
    "admission_application_id" UUID,
    "student_id" UUID,
    "academic_year_id" UUID NOT NULL,
    "semester_id" UUID,
    "period_year" INTEGER,
    "period_month" INTEGER,
    "issue_date" DATE NOT NULL,
    "due_date" DATE,
    "is_opening_balance" BOOLEAN NOT NULL DEFAULT false,
    "fee_package_id" UUID,
    "total_amount" DECIMAL(15,2) NOT NULL,
    "waived_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "written_off_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "paid_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "status" "BillStatus" NOT NULL DEFAULT 'OPEN',
    "max_installment_semesters" INTEGER,
    "note" TEXT,
    "void_reason" TEXT,
    "issue_journal_entry_id" UUID,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_bill_items" (
    "id" UUID NOT NULL,
    "bill_id" UUID NOT NULL,
    "payer_user_id" UUID NOT NULL,
    "fee_type_id" UUID NOT NULL,
    "fund_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "receivable_coa_id" UUID NOT NULL,
    "revenue_coa_id" UUID NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "period_year" INTEGER,
    "period_month" INTEGER,
    "amount" DECIMAL(15,2) NOT NULL,
    "waived_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "written_off_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "paid_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "is_voided" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_bill_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_bill_adjustments" (
    "id" UUID NOT NULL,
    "bill_id" UUID NOT NULL,
    "bill_item_id" UUID NOT NULL,
    "kind" "BillAdjustmentKind" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "approved_by" UUID NOT NULL,
    "journal_entry_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_bill_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_payments" (
    "id" UUID NOT NULL,
    "receipt_number" VARCHAR(30) NOT NULL,
    "payment_date" DATE NOT NULL,
    "payer_user_id" UUID NOT NULL,
    "cash_account_id" UUID NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "total_amount" DECIMAL(15,2) NOT NULL,
    "proof_file_id" UUID,
    "note" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'POSTED',
    "void_reason" TEXT,
    "received_by" UUID NOT NULL,
    "journal_entry_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_payment_allocations" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "bill_id" UUID NOT NULL,
    "bill_item_id" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_savings_accounts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "current_balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_savings_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_savings_transactions" (
    "id" UUID NOT NULL,
    "slip_number" VARCHAR(30) NOT NULL,
    "savings_account_id" UUID NOT NULL,
    "transaction_date" DATE NOT NULL,
    "type" "SavingsTxType" NOT NULL,
    "cash_account_id" UUID NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "balance_after" DECIMAL(15,2) NOT NULL,
    "note" TEXT,
    "status" "SavingsTxStatus" NOT NULL DEFAULT 'POSTED',
    "void_reason" TEXT,
    "processed_by" UUID NOT NULL,
    "journal_entry_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_savings_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fee_types_code_key" ON "fee_types"("code");

-- CreateIndex
CREATE INDEX "fee_types_fund_id_is_active_idx" ON "fee_types"("fund_id", "is_active");

-- CreateIndex
CREATE INDEX "fee_types_category_id_idx" ON "fee_types"("category_id");

-- CreateIndex
CREATE INDEX "fee_types_receivable_coa_id_idx" ON "fee_types"("receivable_coa_id");

-- CreateIndex
CREATE INDEX "fee_types_revenue_coa_id_idx" ON "fee_types"("revenue_coa_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_packages_code_key" ON "fee_packages"("code");

-- CreateIndex
CREATE INDEX "fee_package_items_fee_type_id_idx" ON "fee_package_items"("fee_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_package_items_fee_package_id_fee_type_id_key" ON "fee_package_items"("fee_package_id", "fee_type_id");

-- CreateIndex
CREATE INDEX "student_fee_concessions_user_id_fee_type_id_is_active_idx" ON "student_fee_concessions"("user_id", "fee_type_id", "is_active");

-- CreateIndex
CREATE INDEX "student_fee_concessions_fee_type_id_idx" ON "student_fee_concessions"("fee_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_bills_bill_number_key" ON "student_bills"("bill_number");

-- CreateIndex
CREATE INDEX "student_bills_payer_user_id_status_idx" ON "student_bills"("payer_user_id", "status");

-- CreateIndex
CREATE INDEX "student_bills_academic_year_id_status_idx" ON "student_bills"("academic_year_id", "status");

-- CreateIndex
CREATE INDEX "student_bills_due_date_status_idx" ON "student_bills"("due_date", "status");

-- CreateIndex
CREATE INDEX "student_bills_issue_date_idx" ON "student_bills"("issue_date");

-- CreateIndex
CREATE INDEX "student_bills_fee_package_id_idx" ON "student_bills"("fee_package_id");

-- CreateIndex
CREATE INDEX "student_bills_issue_journal_entry_id_idx" ON "student_bills"("issue_journal_entry_id");

-- CreateIndex
CREATE INDEX "student_bill_items_bill_id_idx" ON "student_bill_items"("bill_id");

-- CreateIndex
CREATE INDEX "student_bill_items_fee_type_id_idx" ON "student_bill_items"("fee_type_id");

-- CreateIndex
CREATE INDEX "student_bill_items_fund_id_idx" ON "student_bill_items"("fund_id");

-- CreateIndex
CREATE INDEX "student_bill_items_category_id_idx" ON "student_bill_items"("category_id");

-- CreateIndex
CREATE INDEX "student_bill_items_payer_user_id_is_voided_idx" ON "student_bill_items"("payer_user_id", "is_voided");

-- CreateIndex
CREATE UNIQUE INDEX "student_bill_items_monthly_unique" ON "student_bill_items"("payer_user_id", "fee_type_id", "period_year", "period_month") WHERE ("period_year" IS NOT NULL AND "period_month" IS NOT NULL AND "is_voided" = false);

-- CreateIndex
CREATE INDEX "student_bill_adjustments_bill_id_idx" ON "student_bill_adjustments"("bill_id");

-- CreateIndex
CREATE INDEX "student_bill_adjustments_bill_item_id_idx" ON "student_bill_adjustments"("bill_item_id");

-- CreateIndex
CREATE INDEX "student_bill_adjustments_journal_entry_id_idx" ON "student_bill_adjustments"("journal_entry_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_payments_receipt_number_key" ON "student_payments"("receipt_number");

-- CreateIndex
CREATE INDEX "student_payments_payment_date_idx" ON "student_payments"("payment_date");

-- CreateIndex
CREATE INDEX "student_payments_payer_user_id_status_idx" ON "student_payments"("payer_user_id", "status");

-- CreateIndex
CREATE INDEX "student_payments_cash_account_id_idx" ON "student_payments"("cash_account_id");

-- CreateIndex
CREATE INDEX "student_payments_journal_entry_id_idx" ON "student_payments"("journal_entry_id");

-- CreateIndex
CREATE INDEX "student_payment_allocations_bill_id_idx" ON "student_payment_allocations"("bill_id");

-- CreateIndex
CREATE INDEX "student_payment_allocations_bill_item_id_idx" ON "student_payment_allocations"("bill_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_payment_allocations_payment_id_bill_item_id_key" ON "student_payment_allocations"("payment_id", "bill_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_savings_accounts_user_id_key" ON "student_savings_accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_savings_transactions_slip_number_key" ON "student_savings_transactions"("slip_number");

-- CreateIndex
CREATE INDEX "student_savings_transactions_savings_account_id_transaction_idx" ON "student_savings_transactions"("savings_account_id", "transaction_date");

-- CreateIndex
CREATE INDEX "student_savings_transactions_transaction_date_idx" ON "student_savings_transactions"("transaction_date");

-- CreateIndex
CREATE INDEX "student_savings_transactions_cash_account_id_idx" ON "student_savings_transactions"("cash_account_id");

-- CreateIndex
CREATE INDEX "student_savings_transactions_journal_entry_id_idx" ON "student_savings_transactions"("journal_entry_id");

-- AddForeignKey
ALTER TABLE "fee_types" ADD CONSTRAINT "fee_types_fund_id_fkey" FOREIGN KEY ("fund_id") REFERENCES "funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_types" ADD CONSTRAINT "fee_types_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "transaction_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_types" ADD CONSTRAINT "fee_types_receivable_coa_id_fkey" FOREIGN KEY ("receivable_coa_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_types" ADD CONSTRAINT "fee_types_revenue_coa_id_fkey" FOREIGN KEY ("revenue_coa_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_package_items" ADD CONSTRAINT "fee_package_items_fee_package_id_fkey" FOREIGN KEY ("fee_package_id") REFERENCES "fee_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_package_items" ADD CONSTRAINT "fee_package_items_fee_type_id_fkey" FOREIGN KEY ("fee_type_id") REFERENCES "fee_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_fee_concessions" ADD CONSTRAINT "student_fee_concessions_fee_type_id_fkey" FOREIGN KEY ("fee_type_id") REFERENCES "fee_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bills" ADD CONSTRAINT "student_bills_fee_package_id_fkey" FOREIGN KEY ("fee_package_id") REFERENCES "fee_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bills" ADD CONSTRAINT "student_bills_issue_journal_entry_id_fkey" FOREIGN KEY ("issue_journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_items" ADD CONSTRAINT "student_bill_items_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "student_bills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_items" ADD CONSTRAINT "student_bill_items_fee_type_id_fkey" FOREIGN KEY ("fee_type_id") REFERENCES "fee_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_items" ADD CONSTRAINT "student_bill_items_fund_id_fkey" FOREIGN KEY ("fund_id") REFERENCES "funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_items" ADD CONSTRAINT "student_bill_items_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "transaction_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_items" ADD CONSTRAINT "student_bill_items_receivable_coa_id_fkey" FOREIGN KEY ("receivable_coa_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_items" ADD CONSTRAINT "student_bill_items_revenue_coa_id_fkey" FOREIGN KEY ("revenue_coa_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_adjustments" ADD CONSTRAINT "student_bill_adjustments_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "student_bills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_adjustments" ADD CONSTRAINT "student_bill_adjustments_bill_item_id_fkey" FOREIGN KEY ("bill_item_id") REFERENCES "student_bill_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_bill_adjustments" ADD CONSTRAINT "student_bill_adjustments_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payments" ADD CONSTRAINT "student_payments_cash_account_id_fkey" FOREIGN KEY ("cash_account_id") REFERENCES "cash_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payments" ADD CONSTRAINT "student_payments_proof_file_id_fkey" FOREIGN KEY ("proof_file_id") REFERENCES "finance_proof_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payments" ADD CONSTRAINT "student_payments_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payment_allocations" ADD CONSTRAINT "student_payment_allocations_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "student_payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payment_allocations" ADD CONSTRAINT "student_payment_allocations_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "student_bills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payment_allocations" ADD CONSTRAINT "student_payment_allocations_bill_item_id_fkey" FOREIGN KEY ("bill_item_id") REFERENCES "student_bill_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_savings_transactions" ADD CONSTRAINT "student_savings_transactions_savings_account_id_fkey" FOREIGN KEY ("savings_account_id") REFERENCES "student_savings_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_savings_transactions" ADD CONSTRAINT "student_savings_transactions_cash_account_id_fkey" FOREIGN KEY ("cash_account_id") REFERENCES "cash_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_savings_transactions" ADD CONSTRAINT "student_savings_transactions_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

