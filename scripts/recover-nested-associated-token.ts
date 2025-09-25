import { secretKeys } from '../private-keys';
import * as solKit from '@solana/kit';
import * as solToken from '@solana-program/token';
import { pipe } from '@solana/functional';

const url = 'http://localhost:8899';
const wsUrl = 'ws://localhost:8900';

// Where the wrong tokens are (bitpay.T.W address)
const nestedAssociatedAccountAddress = solKit.address('26L18feXUjZJeYodLi8cdRFGRt7LDhBVGebTh8KiCTAQ');
// W mint
const nestedTokenMintAddress = solKit.address('4hXZFAWDTQuVNLxoVDweUYTqwWDHvuM8Hp3YidZgPi2f');
// Where the tokens should be recovered to
const destinationAssociatedAccountAddress = solKit.address('6pdWveEhSmDJi3LgxYKbgCbL6yyGVuxPGkzo2MRrfoy1');
// The associated account that owns the nested account (T)
const ownerAssociatedAccountAddress = solKit.address('EFwj5bC1yE1SPwGsXYTULQMknPEfY6c4nGzJVUxh4MmT');
// The mint associated with the owner ATA that owns the nested account with the wrong tokens (T)
const ownerTokenMintAddress = solKit.address('E31hLqT9yA11iNUWwHAbotPx9VbZTCEhLL2qF8EinPX5');
const secretKeyDev = secretKeys.bp_receiver;
const secretKeyLocal = [248,228,143,87,68,29,163,145,63,133,156,172,168,2,30,38,119,233,101,83,147,180,103,22,218,212,20,138,36,93,207,212,95,134,201,124,101,8,125,198,225,53,49,38,92,47,59,105,136,77,3,138,249,20,63,82,28,22,121,135,238,190,247,182];
const secretKey = secretKeyLocal;

(async () => {
    // Our Solana wallet
    const walletKeypair = await solKit.createKeyPairSignerFromBytes(Uint8Array.from(secretKey));

    const instruction = solToken.getRecoverNestedAssociatedTokenInstruction(
        {
            nestedAssociatedAccountAddress,
            nestedTokenMintAddress,
            destinationAssociatedAccountAddress,
            ownerAssociatedAccountAddress,
            ownerTokenMintAddress,
            walletAddress: walletKeypair
        }
    );
    
    const rpc = solKit.createSolanaRpc(url);
    const rpcSubscriptions = solKit.createSolanaRpcSubscriptions(wsUrl);
    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();

    const transactionMessage = pipe(
        solKit.createTransactionMessage({ version: 0 }),
        (tx) => solKit.setTransactionMessageFeePayerSigner(walletKeypair, tx),
        (tx) => solKit.setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        (tx) => solKit.appendTransactionMessageInstructions(
            [instruction], tx
        )
    );

    const signedTransactionMessage = await solKit.signTransactionMessageWithSigners(transactionMessage);
    const sendAndConfirmTransaction = solKit.sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });
    await sendAndConfirmTransaction(signedTransactionMessage, { commitment: 'confirmed' });
    console.log('Success');
    const sig = solKit.getSignatureFromTransaction(signedTransactionMessage);
    console.log('sig', sig);
    return sig;
})().catch((error) => {
    console.error('Error recovering nested associated token:', error);
    process.exit(1);
})