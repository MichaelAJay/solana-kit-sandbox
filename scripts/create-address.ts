import * as solKit from '@solana/kit';
import * as solSystem from '@solana-program/system';
import { secretKeys } from '../private-keys';
import * as fs from 'fs';
import * as path from 'path';

(async () => {
    const url = 's://api.devnet.solana.com'
    const rpc = solKit.createSolanaRpc(`http${url}`);
    const rpcSubscriptions = solKit.createSolanaRpcSubscriptions(`ws${url}`);
    const payerKeypair = await solKit.createKeyPairSignerFromBytes(Uint8Array.from(secretKeys.payer));
    console.log('payer is ', payerKeypair.address);

    const newAccount = await solKit.generateKeyPairSigner();
    console.log(newAccount);
    // --- STUB: export placeholder bytes for newAccount ---
    try {
        const keysDir = path.resolve(process.cwd(), 'keys');
        if (!fs.existsSync(keysDir)) fs.mkdirSync(keysDir, { recursive: true });
        const outfile = path.join(keysDir, `${newAccount.address}.json`);

        console.log(newAccount.keyPair.privateKey);
        console.log(JSON.stringify(newAccount.keyPair.privateKey));
        fs.writeFileSync(outfile, JSON.stringify(newAccount.keyPair.privateKey));
        console.log('wrote stub key file:');

        // Attempt re-import and compare
        try {
            const imported = JSON.parse(fs.readFileSync(outfile, 'utf8')) as number[];
            const newImportedKeypair = await solKit.createKeyPairSignerFromBytes(Uint8Array.from(imported));
            console.log('newAccount address:', newAccount.address);
            console.log('re-imported address:', newImportedKeypair.address);
            console.log('addresses match:', newAccount.address === newImportedKeypair.address);
        } catch (e) {
            console.warn('stub re-import failed (expected until real bytes used):', (e as Error).message);
        }
    } catch (e) {
        console.warn('failed to write stub key file:', (e as Error).message);
    }
    
    const space = 0n;
    const rentLamports = await rpc.getMinimumBalanceForRentExemption(space).send();
    const createAccountInstruction = solSystem.getCreateAccountInstruction({
        payer: payerKeypair,
        newAccount,
        lamports: rentLamports,
        programAddress: solSystem.SYSTEM_PROGRAM_ADDRESS,
        space
    });

    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const transactionMessage = solKit.pipe(
        solKit.createTransactionMessage({ version: 0 }),
        (tx) => solKit.setTransactionMessageFeePayerSigner(payerKeypair, tx),
        (tx) => solKit.setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        (tx) => solKit.appendTransactionMessageInstructions([createAccountInstruction], tx)
    );
})()