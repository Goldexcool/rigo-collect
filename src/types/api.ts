export interface HealthResponse {
  status: string;
  service: string;
}

export interface NestError {
  statusCode?: number;
  message: string | string[];
  error?: string;
  raw?: unknown;
}

export interface IssueTokenRequest {
  clientId: string;
  clientSecret: string;
}

export interface IssueTokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number | string;
}

export type IssueTokenApiResponse = ApiResponseBase<IssueTokenResponse>;

export interface ApiResponseBase<TData, TMeta = unknown | null> {
  status: boolean;
  message: string;
  meta: TMeta | null;
  data: TData;
}

export interface CurrencyPublic {
  id: string;
  code: string;
  name: string;
  symbol: string;
  status: boolean;
  countryCode: string;
}

export interface AccountAddress {
  id: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  bankCode: string;
  isDefaultAccountAddress: boolean;
  status: string;
}

export interface Account {
  id: string;
  name: string;
  currency: CurrencyPublic;
  accountAddress: AccountAddress[];
  balance: number;
  status: string;
  createdAt: string;
}

export type AccountsListResponse = ApiResponseBase<Account[]>;

export interface CreateSubaccountRequest {
  accountId: string;
  accountName: string;
  currency: string;
}

export interface ParentAccount {
  id: string;
  name: string;
  status: string;
}

export interface SubAccount {
  id: string;
  status: string;
  accountNumber: string;
  accountName: string;
  bankCode: string;
  bankName: string;
  type: string;
  parentAccount: ParentAccount;
  currency: CurrencyPublic;
}

export type CreateSubaccountResponse = ApiResponseBase<SubAccount>;
export type GetSubaccountResponse = ApiResponseBase<SubAccount>;

export interface SubaccountSummary {
  id: string;
  accountNumber: string;
  accountName: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SubaccountsListData {
  data: SubaccountSummary[];
  meta: PaginationMeta;
}

export type SubaccountsListResponse = ApiResponseBase<SubaccountsListData>;

export interface Bank {
  name: string;
  code: string;
}

export interface ResolveAccountRequest {
  accountNumber: string;
  bankCode: string;
}

export interface ResolveAccountResponse {
  accountName: string;
  accountNumber: string;
  bankCode: string;
}

export type ResolveAccountApiResponse = ApiResponseBase<ResolveAccountResponse>;

export interface PayoutFeeRequest {
  amount: number;
}

export interface PayoutFeeBreakdown {
  fee: number;
  vat: number;
  total: number;
}

export type PayoutFeeResponse = ApiResponseBase<PayoutFeeBreakdown>;

export interface PayoutDestination {
  accountNumber: string;
  bankCode: string;
  bankName?: string;
  accountName?: string;
}

export interface InitiatePayoutRequest {
  accountId: string;
  amount: number;
  currency: string;
  pin: number;
  destination: PayoutDestination;
  narration?: string;
  reference?: string;
}

export interface InitiatePayoutResult {
  reference: string;
  status: string;
}

export type InitiatePayoutResponse = ApiResponseBase<InitiatePayoutResult>;

export interface TransactionMeta {
  feeRule: unknown | null;
  afterBalance: unknown | null;
  beforeBalance: unknown | null;
}

export interface TransactionAccount {
  id: string;
  name: string;
  status: string;
  currency: CurrencyPublic;
  collectionAccount: unknown | null;
  payer: unknown | null;
  meta: TransactionMeta;
}

export interface Transaction {
  id: string;
  reference: string;
  transactionId: string;
  amount: number;
  settlementAmount: number;
  fee: number;
  currency: string;
  type: "credit" | "debit";
  status: string;
  createdAt: string;
  updatedAt: string;
  account: TransactionAccount;
}

export interface TransactionsPageMeta {
  limit: number;
  page: number;
  totalItems: number;
  itemsPerPage: number;
  totalPages: number;
}

export interface TransactionsListData {
  transactions: Transaction[];
  meta: TransactionsPageMeta;
}

export type TransactionsListResponse = ApiResponseBase<TransactionsListData>;

export interface GetTransactionData {
  transaction: {
    id: string;
    reference: string;
    status: string;
  };
}

export type GetTransactionResponse = ApiResponseBase<GetTransactionData>;
