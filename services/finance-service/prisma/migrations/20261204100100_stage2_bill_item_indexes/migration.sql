-- CreateIndex
CREATE INDEX "student_bill_items_receivable_coa_id_idx" ON "student_bill_items"("receivable_coa_id");

-- CreateIndex
CREATE INDEX "student_bill_items_revenue_coa_id_idx" ON "student_bill_items"("revenue_coa_id");

-- CreateIndex
CREATE INDEX "student_payments_proof_file_id_idx" ON "student_payments"("proof_file_id");

