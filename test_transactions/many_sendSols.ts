import * as solKit from '@solana/kit';
import * as solSystem from '@solana-program/system';
import * as solToken from '@solana-program/token';
import * as solMemo from '@solana-program/memo';
import { secretKeys } from '../private-keys';

const validAddresses = [
    '8fGZM98zmKB7vX1yNVJzTggABXvqMyLgYzhTuPFiVUVL',
    'DmBmutMhjhn7e3c34WBd3Qz71zwb3t4ew5VcFXtPbhH1',
    '3uy9LzaMdnFfAPWq13U5D3s1itomozorKE2KX5LZJaMC',
    'H9hALrpQTAPLNiGG9VEi8MQRsh6CcVhfnEJnKDfALFRA',
    'Fmfv9ePkHXZWJ99XxaieCXuy7cEdes1KZ97pgmgfKUC1',
];
const targetAddress = 'yoNTnbkCS7Xx23eDigqS5DhhuoNfmtGBx8ZPMRvMiub';

// Configuration for SPL token (matching multipay.ts)
const config = {
    mintAddress: 'GyzJqvgPYuPnzKew7UZR517wgRR8U16PxHWWgef4fbgs',
    mintAuthority: '3v1MBkq73yuitDZKtje2RkZUuVtg6KA2jNgz8EcbqiS7',
    decimals: 6,
};

const getRandomTransactionInstruction = async (
    source: solKit.KeyPairSigner<string>, 
    destinationAddress: solKit.Address<string>
) => {
    const randomNumber = Math.ceil(Math.random() * 3);

    const mint = solKit.address(config.mintAddress);
    const [destinationAtaAddress] = await solToken.findAssociatedTokenPda({ 
        owner: destinationAddress, 
        tokenProgram: solToken.TOKEN_PROGRAM_ADDRESS, 
        mint 
    });
    const possibleAtaTargets = [destinationAtaAddress];
    if (destinationAddress === 'yoNTnbkCS7Xx23eDigqS5DhhuoNfmtGBx8ZPMRvMiub') {
        // Our address
        possibleAtaTargets.push(solKit.address('CE1thWDG5FEL4FckTrty6gh8huxFA5PX4EFAD8mFFsDX')); // Our nested ATA
    }

    const destinationAtaRandomIndex = Math.floor(Math.random() * possibleAtaTargets.length);
    const destinationAtaTarget = possibleAtaTargets[destinationAtaRandomIndex];

    const ERROR_SOL_AMT = BigInt(2288485858700);
    const ERROR_TOKEN_AMT = BigInt(1000000000000000);
    // The higher this factor is, the less likely it is to take effect. A factor of 1 will DEFINITELY create the attack. 
    // The chance is 1:factor
    const ATTACK_RANDOMIZER_FACTOR = 50;
    const attackRandomizer = Math.ceil(Math.random() * ATTACK_RANDOMIZER_FACTOR);

    switch (randomNumber) {
        // Send SOL
        case 1: {
            // Send SOL to the destination address OR its ATA OR, if ours, the nested ATA
            const randomIndex = Math.floor(Math.random() * (possibleAtaTargets.length + 1));
            const destinations = [destinationAddress, ...possibleAtaTargets];

            // Create SOL transfer instruction
            const randomSolAmount = attackRandomizer === ATTACK_RANDOMIZER_FACTOR ? ERROR_SOL_AMT : BigInt(Math.floor(Math.random() * (1_000_000 - 1_000 + 1)) + 1_000);
            return solSystem.getTransferSolInstruction({
                amount: solKit.lamports(randomSolAmount),
                destination: destinations[randomIndex],
                source
            });
        }
        case 2: {
            // Create SPL checked instruction
            const randomSplAmount = attackRandomizer === ATTACK_RANDOMIZER_FACTOR ? ERROR_TOKEN_AMT : BigInt(Math.floor(Math.random() * (100_000 - 100 + 1)) + 100); // Random SPL amount
            
            // Derive the ATAs
            const [sourceAtaAddress] = await solToken.findAssociatedTokenPda({ 
                owner: source.address, 
                tokenProgram: solToken.TOKEN_PROGRAM_ADDRESS, 
                mint 
            });

            return solToken.getTransferCheckedInstruction({
                source: sourceAtaAddress,
                mint,
                destination: destinationAtaTarget,
                authority: solKit.address(config.mintAuthority),
                amount: randomSplAmount,
                decimals: config.decimals
            });
        }
        case 3: {
            // Create SPL unchecked instruction
            const randomSplAmount = attackRandomizer === ATTACK_RANDOMIZER_FACTOR ? ERROR_TOKEN_AMT : BigInt(Math.floor(Math.random() * (50_000 - 50 + 1)) + 50); // Random SPL amount
            
            // Derive the ATAs
            const [sourceAtaAddress] = await solToken.findAssociatedTokenPda({ 
                owner: source.address, 
                tokenProgram: solToken.TOKEN_PROGRAM_ADDRESS, 
                mint 
            });

            return solToken.getTransferInstruction({
                source: sourceAtaAddress,
                destination: destinationAtaTarget,
                authority: solKit.address(config.mintAuthority),
                amount: randomSplAmount
            });
        }
        default:
            throw new Error(`Unexpected random number: ${randomNumber}`);
    }
};

(async () => {
    const url = 's://api.devnet.solana.com'
    const rpc = solKit.createSolanaRpc(`http${url}`);
    const rpcSubscriptions = solKit.createSolanaRpcSubscriptions(`ws${url}`);
    const payerKeypair = await solKit.createKeyPairSignerFromBytes(Uint8Array.from(secretKeys.payer));
    
    // Increase TARGET_ADDRESS_FACTOR to increase the upper bound of randomNumberOfTargetAddresses
    const TARGET_ADDRESS_FACTOR = 4;
    const randomNumberOfTargetAddresses = Math.ceil(Math.random() * TARGET_ADDRESS_FACTOR);
    console.log('Random number of target addresses', randomNumberOfTargetAddresses);

    // Random addresses - the higher the TARGET_ADDRESS_FACTOR, the higher the LIKELIHOOD of getting ours
    const randomAddresses = [...validAddresses, ...(new Array(randomNumberOfTargetAddresses).fill(targetAddress))];

    const instructions = await Promise.all(
        new Array(5).fill('n/a').map(async (_, index) => {
            const randomAddress = randomAddresses[Math.floor(Math.random() * randomAddresses.length)];
            return await getRandomTransactionInstruction(payerKeypair, solKit.address(randomAddress));
        })
    );

    const memoInstruction = solMemo.getAddMemoInstruction({
        memo: 'h2Act5Pz8V8sp9e16Npac3rnnnyogfaei2YFF7Jn2v366tWp1MUfWueVKCg7'
    });

    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const transactionMessage = solKit.pipe(
        solKit.createTransactionMessage({ version: 'legacy' }),
        (tx) => solKit.setTransactionMessageFeePayerSigner(payerKeypair, tx),
        (tx) => solKit.setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        // (tx) => solKit.appendTransactionMessageInstructions([...instructions, memoInstruction], tx)
        (tx) => solKit.appendTransactionMessageInstructions([...instructions], tx)
    );

    const signedTransactionMessage = await solKit.signTransactionMessageWithSigners(transactionMessage);
    const sendAndConfirmTransaction = solKit.sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });
    await sendAndConfirmTransaction(signedTransactionMessage, { commitment: 'confirmed', skipPreflight: true });
    const signature = solKit.getSignatureFromTransaction(signedTransactionMessage);
    console.log('Success!', signature);
})();