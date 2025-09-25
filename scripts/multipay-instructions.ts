import { LAMPORTS_PER_SOL } from "gill";

export const TransferTarget =  {
    BP: 'BP',
    NON_BP: 'NON_BP'
}

export const TransferType =  {
    SOL: 'SOL',
    SPL: 'SPL',
    SPL_UNCHECKED: 'SPL_UNCHECKED'
}

const INVOICE_PAYMENTS = {
    SOL: 0.1,
    USDC: 50,
    USDT: 50
}

const RENT_MIN_IN_SOL = 0.00089088;
const UNDER_RENT_MIN_IN_SOL = 0.00089087;
// const SOL_TO_PAY = 0.045078 * 10e50;
const SPL_TO_PAY = 100
const myMax = 22884858587;

// amount should be in indivisible amount (akin to satoshis)
export const transferInstructions = [
    // { target: TransferTarget.BP, type: TransferType.SOL, amount: (myMax + 1) },
    // { target: TransferTarget.BP, type: TransferType.SOL, amount: (10) },
    { target: TransferTarget.BP, type: TransferType.SOL, amount: (228848585870000) },
    // { target: TransferTarget.BP, type: TransferType.SOL, amount: Math.floor(478234000/2.5) },
    // { target: TransferTarget.NON_BP, type: TransferType.SOL, amount: 10 },
    // { target: TransferTarget.BP, type: TransferType.SPL, amount: SPL_TO_PAY * 10**6 },
    // { target: TransferTarget.BP, type: TransferType.SPL, amount: 50000000/2 },
    // { target: TransferTarget.BP, type: TransferType.SPL, amount: 10000 * 10**12 },
    // { target: TransferTarget.BP, type: TransferType.SPL, amount: 1000 },
    // { target: TransferTarget.BP, type: TransferType.SPL, amount: 1000000000000000 },
    // { target: TransferTarget.BP, type: TransferType.SPL_UNCHECKED, amount: 1234 }
];

export const memo = 'gHepXZKzpJ2icLgEWccXgzC52z2EYoRH57dKJew9hfEpRC17s2TKaLNSyHdN';
export const sendMemo = true;

export const Functionality = {
    PAY: 'pay', // default
    GET_UNSIGNED_TRANSACTION_MESSAGE: 'getUnsignedTransactionMessage',
    GET_SIGNED_TRANSACTION_MESSAGE: 'getSignedTransactionMessage',
} as const;

type FunctionalityType = typeof Functionality[keyof typeof Functionality];

// export const functionality: FunctionalityType = Functionality.GET_UNSIGNED_TRANSACTION_MESSAGE;
export const functionality: FunctionalityType = Functionality.GET_SIGNED_TRANSACTION_MESSAGE;
// export const functionality: FunctionalityType = Functionality.PAY;
