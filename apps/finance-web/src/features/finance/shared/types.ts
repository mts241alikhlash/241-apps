import type { components, operations } from '@mts241alikhlash/finance-api'
import type { components as IdentityComponents } from '@mts241alikhlash/identity-api'
import type { PaginationMeta } from '@mts241alikhlash/web-shared/types/api'
import type { VNodeChild } from 'vue'

export interface TableColumnMeta<TData extends object> {
  align?: 'left' | 'center' | 'right'
  truncate?: boolean
  fixed?: boolean
  sortable?: boolean
  sortKind?: 'grade'
  strong?: boolean
  mobile?: 'hide' | 'title'
  mobileLabel?: string
  mobileValue?: (row: TData) => string | number | null | undefined
  sortValue?: (row: TData) => string | number | null | undefined
  title?: (row: TData) => string | null | undefined
}

export interface TableColumn<TData extends object> {
  id?: string
  accessorKey?: Extract<keyof TData, string>
  accessorFn?: (row: TData) => string | number | boolean | null | undefined
  header: string
  size?: number
  enableSorting?: boolean
  meta?: TableColumnMeta<TData>
  cell?: (context: { row: { original: TData } }) => VNodeChild
}

export type DashboardQuery = NonNullable<
  operations['DashboardController_getDashboard']['parameters']['query']
>
export type DashboardResponse = components['schemas']['DashboardResponseDto']
export type DashboardDailyReceipts =
  components['schemas']['DashboardDailyReceiptsDto']
export type DashboardClassActivityRecap =
  components['schemas']['DashboardClassActivityRecapDto']
export type DashboardCashAccount =
  components['schemas']['DashboardCashAccountDto']
export type DashboardFund = components['schemas']['DashboardFundDto']
export type DashboardMonthlyPoint =
  components['schemas']['DashboardMonthlyPointDto']

export type FundItem = components['schemas']['FundResponseDto']
export type CreateFundPayload = components['schemas']['CreateFundRequestDto']
export type UpdateFundPayload = components['schemas']['UpdateFundRequestDto']

export type TransactionCategoryItem =
  components['schemas']['TransactionCategoryResponseDto']
export type CreateCategoryPayload =
  components['schemas']['CreateTransactionCategoryRequestDto']
export type UpdateCategoryPayload =
  components['schemas']['UpdateTransactionCategoryRequestDto']

export type AccountItem = components['schemas']['AccountResponseDto']
export type CreateAccountPayload =
  components['schemas']['CreateAccountRequestDto']
export type UpdateAccountPayload =
  components['schemas']['UpdateAccountRequestDto']

export type CashAccountItem = components['schemas']['CashAccountResponseDto']
export type CreateCashAccountPayload =
  components['schemas']['CreateCashAccountRequestDto']
export type UpdateCashAccountPayload =
  components['schemas']['UpdateCashAccountRequestDto']

export type FiscalPeriodItem = components['schemas']['FiscalPeriodResponseDto']
export type ReopenPeriodPayload =
  components['schemas']['ReopenFiscalPeriodRequestDto']

export type PostOpeningBalancePayload =
  components['schemas']['PostOpeningBalanceRequestDto']
export type OpeningBalanceLinePayload =
  components['schemas']['OpeningBalanceLineRequestDto']
export type JournalEntryItem = components['schemas']['JournalEntryResponseDto']
export type JournalLineItem = components['schemas']['JournalLineResponseDto']
export type PostManualJournalPayload =
  components['schemas']['PostManualJournalRequestDto']
export type JournalLinePayload = components['schemas']['JournalLineRequestDto']
export type ReverseJournalPayload =
  components['schemas']['ReverseJournalRequestDto']
export type ListJournalsQuery = NonNullable<
  operations['JournalController_list']['parameters']['query']
>

export type CashTransactionItem =
  components['schemas']['CashTransactionResponseDto']
export type CreateCashTransactionPayload =
  components['schemas']['CreateCashTransactionRequestDto']
export type UpdateCashTransactionPayload =
  components['schemas']['UpdateCashTransactionRequestDto']
export type ApproveCashTransactionPayload =
  components['schemas']['ApproveCashTransactionRequestDto']
export type RejectCashTransactionPayload =
  components['schemas']['RejectCashTransactionRequestDto']
export type VoidCashTransactionPayload =
  components['schemas']['VoidCashTransactionRequestDto']
export type ListCashTransactionsQuery = NonNullable<
  operations['CashTransactionController_list']['parameters']['query']
>

export type CashTransferItem = components['schemas']['CashTransferResponseDto']
export type CreateCashTransferPayload =
  components['schemas']['CreateCashTransferRequestDto']
export type FundTransferItem = components['schemas']['FundTransferResponseDto']
export type CreateFundTransferPayload =
  components['schemas']['CreateFundTransferRequestDto']
export type VoidTransferPayload =
  components['schemas']['VoidTransferRequestDto']
export type ListTransfersQuery = NonNullable<
  operations['CashTransferController_list']['parameters']['query']
>

export type CashbookReport = components['schemas']['CashbookReportResponseDto']
export type CashbookEntry = components['schemas']['CashbookEntryDto']
export type CashbookQuery = NonNullable<
  operations['ReportCashController_getCashbook']['parameters']['query']
>
export type FundCashbookReport =
  components['schemas']['FundCashbookReportResponseDto']
export type FundCashbookCategoryBreakdown =
  components['schemas']['FundCashbookCategoryBreakdownDto']
export type FundCashbookQuery = NonNullable<
  operations['ReportCashController_getFundCashbook']['parameters']['query']
>
export type GeneralLedgerReport =
  components['schemas']['GeneralLedgerReportResponseDto']
export type GeneralLedgerAccount =
  components['schemas']['GeneralLedgerAccountDto']
export type GeneralLedgerEntry = components['schemas']['GeneralLedgerEntryDto']
export type GeneralLedgerQuery = NonNullable<
  operations['ReportController_getGeneralLedger']['parameters']['query']
>
export type TrialBalanceReport =
  components['schemas']['TrialBalanceReportResponseDto']
export type TrialBalanceRow = components['schemas']['TrialBalanceRowDto']
export type TrialBalanceQuery = NonNullable<
  operations['ReportController_getTrialBalance']['parameters']['query']
>
export type ActivityReport = components['schemas']['ActivityReportResponseDto']
export type ActivityQuery = NonNullable<
  operations['ReportController_getActivity']['parameters']['query']
>
export type BalanceSheetReport =
  components['schemas']['BalanceSheetReportResponseDto']
export type BalanceSheetQuery = NonNullable<
  operations['ReportController_getBalanceSheet']['parameters']['query']
>
export type CashFlowReport = components['schemas']['CashFlowReportResponseDto']
export type CashFlowItem = components['schemas']['CashFlowItemDto']
export type CashFlowQuery = NonNullable<
  operations['ReportCashController_getCashFlow']['parameters']['query']
>
export type Isak35AccountRow = components['schemas']['Isak35AccountRowDto']
export type TriColumnAmount = components['schemas']['TriColumnAmountDto']
export type ReportType =
  operations['ReportExportController_exportReport']['parameters']['path']['reportType']
export type ExportReportQuery = NonNullable<
  operations['ReportExportController_exportReport']['parameters']['query']
>
export type SchoolUnitLetterhead =
  IdentityComponents['schemas']['SchoolUnitLetterheadResponseDto']
export type AcademicYearRefItem =
  components['schemas']['AcademicYearRefResponseDto']
export type SemesterRefItem = components['schemas']['SemesterRefResponseDto']
export type GradeRefItem = components['schemas']['GradeRefResponseDto']
export type ClassroomRefItem = components['schemas']['ClassroomRefResponseDto']
export type ListClassroomsQuery = NonNullable<
  operations['FinanceReferencesController_listClassrooms']['parameters']['query']
>
export type StudentRefItem = components['schemas']['StudentRefResponseDto']
export type SearchStudentsQuery = NonNullable<
  operations['FinanceReferencesController_listStudents']['parameters']['query']
>
export type ApplicantRefItem = components['schemas']['ApplicantRefResponseDto']
export type SearchApplicantsQuery = NonNullable<
  operations['FinanceReferencesController_listApplicants']['parameters']['query']
>

export type FeeTypeItem = components['schemas']['FeeTypeResponseDto']
export type CreateFeeTypePayload =
  components['schemas']['CreateFeeTypeRequestDto']
export type UpdateFeeTypePayload =
  components['schemas']['UpdateFeeTypeRequestDto']
export type ListFeeTypesQuery = NonNullable<
  operations['FeeTypeController_list']['parameters']['query']
>

export type FeePackageLineItem =
  components['schemas']['FeePackageItemResponseDto']
export type FeePackageItem = components['schemas']['FeePackageResponseDto']
export type FeePackageLinePayload =
  components['schemas']['FeePackageItemInputDto']
export type CreateFeePackagePayload =
  components['schemas']['CreateFeePackageRequestDto']
export type UpdateFeePackagePayload =
  components['schemas']['UpdateFeePackageRequestDto']
export type ListFeePackagesQuery = NonNullable<
  operations['FeePackageController_list']['parameters']['query']
>

export type StudentFeeConcessionItem =
  components['schemas']['StudentFeeConcessionResponseDto']
export type CreateConcessionPayload =
  components['schemas']['CreateStudentFeeConcessionRequestDto']
export type UpdateConcessionPayload =
  components['schemas']['UpdateStudentFeeConcessionRequestDto']
export type ListConcessionsQuery = NonNullable<
  operations['StudentFeeConcessionController_list']['parameters']['query']
>

export type BillLineItem = components['schemas']['BillItemResponseDto']
export type BillAdjustmentItem =
  components['schemas']['BillAdjustmentResponseDto']
export type StudentBillItem = components['schemas']['StudentBillResponseDto']
export type ListBillsQuery = NonNullable<
  operations['BillController_list']['parameters']['query']
>
export type IssueBillPayload = components['schemas']['IssueBillRequestDto']
export type BulkSppPayload = components['schemas']['BulkSppRequestDto']
export type BulkSppResult = components['schemas']['BulkSppResponseDto']
export type AdjustBillPayload = components['schemas']['AdjustBillRequestDto']
export type VoidBillPayload = components['schemas']['VoidBillRequestDto']

export type StudentPaymentItem =
  components['schemas']['StudentPaymentResponseDto']
export type StudentPaymentAllocationItem =
  components['schemas']['StudentPaymentAllocationResponseDto']
export type PaymentProofFileItem =
  components['schemas']['PaymentProofFileResponseDto']
export type PaymentReceiptItem =
  components['schemas']['PaymentReceiptResponseDto']
export type PaymentReceiptLineItem =
  components['schemas']['PaymentReceiptItemResponseDto']
export type PaymentReceiptBillItem =
  components['schemas']['PaymentReceiptBillResponseDto']
export type CreatePaymentPayload =
  components['schemas']['CreatePaymentRequestDto']
export type PaymentAllocationPayload =
  components['schemas']['PaymentAllocationInputDto']
export type VoidPaymentPayload = components['schemas']['VoidPaymentRequestDto']
export type ListPaymentsQuery = NonNullable<
  operations['PaymentController_list']['parameters']['query']
>

export type StudentSavingsAccountItem =
  components['schemas']['StudentSavingsAccountResponseDto']
export type StudentSavingsAccountsMeta =
  components['schemas']['StudentSavingsAccountListMetaDto']
export type StudentSavingsTransactionItem =
  components['schemas']['StudentSavingsTransactionResponseDto']
export type StudentSavingsTransactionsMeta =
  components['schemas']['StudentSavingsTransactionsMetaDto']
export type DepositSavingsPayload =
  components['schemas']['DepositSavingsRequestDto']
export type WithdrawSavingsPayload =
  components['schemas']['WithdrawSavingsRequestDto']
export type VoidSavingsTransactionPayload =
  components['schemas']['VoidSavingsTransactionRequestDto']
export type ListSavingsAccountsQuery = NonNullable<
  operations['SavingsController_listAccounts']['parameters']['query']
>
export type ListSavingsTransactionsQuery = NonNullable<
  operations['SavingsController_listTransactions']['parameters']['query']
>

export type MeFinanceSummary =
  components['schemas']['MeFinanceSummaryResponseDto']
export type MeSavingsMeta = components['schemas']['MeSavingsMetaDto']
export type MeBillsQuery = NonNullable<
  operations['MeFinanceController_listBills']['parameters']['query']
>
export type MePaymentsQuery = NonNullable<
  operations['MeFinanceController_listPayments']['parameters']['query']
>
export type MeSavingsQuery = NonNullable<
  operations['MeFinanceController_getSavings']['parameters']['query']
>

export type MeBankAccountItem =
  components['schemas']['MeBankAccountResponseDto']
export type TransferConfirmationItem =
  components['schemas']['TransferConfirmationResponseDto']
export type TransferConfirmationLineItem =
  components['schemas']['TransferConfirmationItemResponseDto']
export type TransferConfirmationStatus = TransferConfirmationItem['status']
export type ListMeTransferConfirmationsQuery = NonNullable<
  operations['MeTransferConfirmationController_listTransferConfirmations']['parameters']['query']
>
export type ListTransferConfirmationsQuery = NonNullable<
  operations['TransferConfirmationController_list']['parameters']['query']
>
export type ApproveTransferConfirmationPayload =
  components['schemas']['ApproveTransferConfirmationRequestDto']
export type RejectTransferConfirmationPayload =
  components['schemas']['RejectTransferConfirmationRequestDto']

export type UnremittedCashReceiptItem =
  components['schemas']['UnremittedCashReceiptResponseDto']
export type CashierDepositSourceType = UnremittedCashReceiptItem['sourceType']
export type CashierDepositSourceItemPayload =
  components['schemas']['CashierDepositSourceItemInputDto']
export type CashierDepositItem =
  components['schemas']['CashierDepositResponseDto']
export type CashierDepositLineItem =
  components['schemas']['CashierDepositItemResponseDto']
export type CashierDepositDetailItem =
  components['schemas']['CashierDepositDetailResponseDto']
export type CashierDepositStatus = CashierDepositItem['status']
export type ListUnremittedPaymentsQuery = NonNullable<
  operations['CashierDepositController_unremitted']['parameters']['query']
>
export type ListCashierDepositsQuery = NonNullable<
  operations['CashierDepositController_list']['parameters']['query']
>
export type CreateCashierDepositPayload =
  components['schemas']['CreateCashierDepositRequestDto']
export type UpdateCashierDepositPayload =
  components['schemas']['UpdateCashierDepositRequestDto']
export type RejectCashierDepositPayload =
  components['schemas']['RejectCashierDepositRequestDto']

export type ArrearsPayerItem = components['schemas']['ArrearsPayerItemDto']
export type ArrearsStudentStatus = NonNullable<
  ArrearsPayerItem['studentStatus']
>
export type ArrearsReportTotals =
  components['schemas']['ArrearsReportTotalsDto']
export type ArrearsReport = components['schemas']['ArrearsReportResponseDto']
export type ArrearsReportQuery = NonNullable<
  operations['ReportBillingSavingsController_getArrears']['parameters']['query']
>

export type StudentLedgerBill = components['schemas']['StudentLedgerBillDto']
export type StudentBillsSummary =
  components['schemas']['StudentBillsSummaryDto']
export type StudentBillsPaymentsSummary =
  components['schemas']['StudentBillsPaymentsSummaryDto']
export type StudentBillsReport =
  components['schemas']['StudentBillsReportResponseDto']
export type StudentBillsReportQuery = NonNullable<
  operations['ReportBillingSavingsController_getStudentBills']['parameters']['query']
>

export type SavingsRecapItem = components['schemas']['SavingsRecapItemDto']
export type SavingsRecapTotals = components['schemas']['SavingsRecapTotalsDto']
export type SavingsRecapReport =
  components['schemas']['SavingsRecapReportResponseDto']
export type SavingsRecapReportQuery = NonNullable<
  operations['ReportBillingSavingsController_getSavingsRecap']['parameters']['query']
>

export type SavingsCardReport =
  components['schemas']['SavingsCardReportResponseDto']
export type SavingsCardReportQuery = NonNullable<
  operations['ReportBillingSavingsController_getSavingsCard']['parameters']['query']
>

export type AdmissionPaymentStatus =
  components['schemas']['AdmissionPaymentIntegrationItemDto']['status']
export type AdmissionPaymentIntegrationItem =
  components['schemas']['AdmissionPaymentIntegrationItemDto']
export type PostAdmissionPaymentsPayload =
  components['schemas']['PostAdmissionPaymentsRequestDto']
export type PostAdmissionPaymentsResult =
  components['schemas']['PostAdmissionPaymentsResponseDto']
export type ListAdmissionPaymentsQuery = NonNullable<
  operations['IntegrationController_getAdmissionPayments']['parameters']['query']
>

export type PayrollRunKind =
  components['schemas']['PayrollRunIntegrationItemDto']['kind']
export type PayrollRunIntegrationItem =
  components['schemas']['PayrollRunIntegrationItemDto']
export type PostPayrollRunAllocation =
  components['schemas']['PostPayrollRunAllocationDto']
export type PostPayrollRunPayload =
  components['schemas']['PostPayrollRunRequestDto']
export type PostPayrollRunResult =
  components['schemas']['PostPayrollRunResponseDto']
export type ListPayrollRunsQuery = NonNullable<
  operations['IntegrationController_getPayrollRuns']['parameters']['query']
>

export type BudgetPlanStatus =
  components['schemas']['BudgetPlanResponseDto']['status']
export type BudgetLineInput = components['schemas']['BudgetLineInputDto']
export type BudgetLineItem = components['schemas']['BudgetLineResponseDto']
export type BudgetPlanItem = components['schemas']['BudgetPlanResponseDto']
export type CreateBudgetPlanPayload =
  components['schemas']['CreateBudgetPlanRequestDto']
export type UpdateBudgetPlanPayload =
  components['schemas']['UpdateBudgetPlanRequestDto']
export type ListBudgetsQuery = NonNullable<
  operations['BudgetController_list']['parameters']['query']
>
export type BudgetRealizationLineItem =
  components['schemas']['BudgetRealizationLineResponseDto']
export type BudgetRealizationTotals =
  components['schemas']['BudgetRealizationTotalsResponseDto']
export type BudgetRealizationResponse =
  components['schemas']['BudgetRealizationResponseDto']

export interface DateRangeValue {
  start: string
  end: string
}

export interface PaginatedResult<T> {
  data: T[]
  meta: PaginationMeta & { totalPages?: number }
}
