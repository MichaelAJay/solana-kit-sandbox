import * as solKit from '@solana/kit';
import * as solSystem from '@solana-program/system';
import { secretKeys } from '../private-keys';

const NUM_ACCTS_TO_CREATE = 10;

(async () => {
    const url = 's://api.devnet.solana.com'
    const rpc = solKit.createSolanaRpc(`http${url}`);
    const rpcSubscriptions = solKit.createSolanaRpcSubscriptions(`ws${url}`);
    const payerKeypair = await solKit.createKeyPairSignerFromBytes(Uint8Array.from(secretKeys.payer));
    console.log('payer is ', payerKeypair.address);

    const keypairSigners = await Promise.all((new Array(5).fill('n/a')).map(() => solKit.generateKeyPairSigner()));
    for (const kps of keypairSigners) {
        console.log(kps.address);
        // Write out to a file in the keys directory (../keys from here)
        // The file name should be whatever the address is, and the contents of the file should be 
    }
    
    const space = 0n;
    const rentLamports = await rpc.getMinimumBalanceForRentExemption(space).send();
    const createAccountInstructions = keypairSigners.map(newAccount => solSystem.getCreateAccountInstruction({
        payer: payerKeypair,
        newAccount,
        lamports: rentLamports,
        programAddress: solSystem.SYSTEM_PROGRAM_ADDRESS,
        space
    }));

    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const transactionMessage = solKit.pipe(
        solKit.createTransactionMessage({ version: 'legacy' }),
        (tx) => solKit.setTransactionMessageFeePayerSigner(payerKeypair, tx),
        (tx) => solKit.setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        (tx) => solKit.appendTransactionMessageInstructions(createAccountInstructions, tx)
    );

    const signedTransactionMessage = await solKit.signTransactionMessageWithSigners(transactionMessage);
    const sendAndConfirmTransaction = solKit.sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });
    await sendAndConfirmTransaction(signedTransactionMessage, { commitment: 'confirmed' });
    const signature = solKit.getSignatureFromTransaction(signedTransactionMessage);
    console.log('Success!', signature);
})()