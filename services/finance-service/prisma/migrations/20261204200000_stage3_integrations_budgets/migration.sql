-- CreateEnum
CREATE TYPE "BudgetPlanStatus" AS ENUM ('DRAFT', 'APPROVED', 'SUPERSEDED');

-- CreateTable
CREATE TABLE "budget_plans" (
    "id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "BudgetPlanStatus" NOT NULL DEFAULT 'DRAFT',
    "approved_by" UUID,
    "approved_at" TIMESTAMP(3),
    "created_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "budget_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_lines" (
    "id" UUID NOT NULL,
    "budget_plan_id" UUID NOT NULL,
    "fund_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "planned_amount" DECIMAL(15,2) NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "budget_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "budget_plans_academic_year_id_status_idx" ON "budget_plans"("academic_year_id", "status");

-- CreateIndex
CREATE INDEX "budget_plans_start_date_end_date_idx" ON "budget_plans"("start_date", "end_date");

-- CreateIndex
CREATE UNIQUE INDEX "budget_plans_academic_year_id_version_key" ON "budget_plans"("academic_year_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "budget_plans_approved_academic_year_key" ON "budget_plans"("academic_year_id") WHERE ("status" = 'APPROVED');

-- CreateIndex
CREATE INDEX "budget_lines_budget_plan_id_idx" ON "budget_lines"("budget_plan_id");

-- CreateIndex
CREATE INDEX "budget_lines_fund_id_idx" ON "budget_lines"("fund_id");

-- CreateIndex
CREATE INDEX "budget_lines_category_id_idx" ON "budget_lines"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "budget_lines_budget_plan_id_fund_id_category_id_key" ON "budget_lines"("budget_plan_id", "fund_id", "category_id");

-- AddForeignKey
ALTER TABLE "budget_lines" ADD CONSTRAINT "budget_lines_budget_plan_id_fkey" FOREIGN KEY ("budget_plan_id") REFERENCES "budget_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_lines" ADD CONSTRAINT "budget_lines_fund_id_fkey" FOREIGN KEY ("fund_id") REFERENCES "funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_lines" ADD CONSTRAINT "budget_lines_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "transaction_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
