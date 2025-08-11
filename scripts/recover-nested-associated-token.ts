import { secretKeys } from '../private-keys';
import * as solKit from '@solana/kit';
import * as solToken from '@solana-program/token';
import { pipe } from '@solana/functional';

const nestedAssociatedAccountAddress = solKit.address('CE1thWDG5FEL4FckTrty6gh8huxFA5PX4EFAD8mFFsDX'); // Where funds are going
const tokenMintAddress = solKit.address('GyzJqvgPYuPnzKew7UZR517wgRR8U16PxHWWgef4fbgs'); // Token mint
const destinationAssociatedAccountAddress = solKit.address('J6duDTMFGLehTenoP4Xmbc3FumgjpDdcbmnrVnR49NWe'); // Where funds SHOULD be going

(async () => {
    // Our Solana wallet
    const walletKeypair = await solKit.createKeyPairSignerFromBytes(Uint8Array.from(secretKeys.bp_receiver));

    // walletKeypair owns destinationAssociatedAccountAddress, which owns nestedAssociatedAccountAddress
    // Note walletAddress below is the KEYPAIR, not the receiving address. I think that's because 
    const instruction = solToken.getRecoverNestedAssociatedTokenInstruction(
        {
            nestedAssociatedAccountAddress,
            nestedTokenMintAddress: tokenMintAddress,
            destinationAssociatedAccountAddress,
            ownerAssociatedAccountAddress: destinationAssociatedAccountAddress,
            ownerTokenMintAddress: tokenMintAddress,
            walletAddress: walletKeypair
        }
    );
    
    const rpc = solKit.createSolanaRpc('https://api.devnet.solana.com');
    const rpcSubscriptions = solKit.createSolanaRpcSubscriptions('wss://api.devnet.solana.com');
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
})()