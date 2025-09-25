import { secretKeys } from './private-keys';
import * as solKit from '@solana/kit';
import * as solToken from '@solana-program/token';

const url = 'http://localhost:8899';
const secretKeyLocal = [172,5,55,123,196,220,192,105,8,220,45,22,54,246,73,70,175,134,200,245,4,143,59,2,245,122,136,61,23,98,153,250,132,181,142,26,163,39,144,19,132,173,84,62,39,158,227,154,70,223,27,171,133,108,50,222,76,54,54,217,232,108,222,64];

// Your current addresses
const nestedTokenMintAddress = solKit.address('AUqnNwYx19B2dTNfR2skUnbKb9smAxbWp8yAEoVV79KJ');
const ownerTokenMintAddress = solKit.address('9pcMdTmsMDZZ5Y6qY5mtXDWsKvpD1mrhj3zYqsWtSNaV');
const currentDestinationAddress = solKit.address('22fwWxsRMMXERcohW1674jfApCTMHQS9GZCNNkuaTuHF');
const ownerAssociatedAccountAddress = solKit.address('3X241RtvxftdcD8bHAGFpy9RR1M2aozkT9XdnK3GKNWv');
const nestedAssociatedAccountAddress = solKit.address('GHqRvQkPVwrFdLdToyQMzuuK4x91W7Di4oGoChDBs432');

(async () => {
    // Derive wallet address from secret key
    const walletKeypair = await solKit.createKeyPairSignerFromBytes(Uint8Array.from(secretKeyLocal));
    console.log('Wallet Address:', walletKeypair.address);
    
    const rpc = solKit.createSolanaRpc(url);
    
    // Get all token accounts owned by the wallet
    const getTokenAccountsByOwnerResponse = await rpc.getTokenAccountsByOwner(
        walletKeypair.address, 
        { programId: solToken.TOKEN_PROGRAM_ADDRESS }, 
        { encoding: 'jsonParsed' }
    ).send();
    
    console.log('\n=== Wallet Token Accounts ===');
    getTokenAccountsByOwnerResponse.value.forEach((account, i) => {
        const data = account.account.data;
        console.log(`Account ${i}:`);
        console.log(`  Address: ${account.pubkey}`);
        console.log(`  Mint: ${data.parsed.info.mint}`);
        console.log(`  Amount: ${data.parsed.info.tokenAmount.uiAmount}`);
        console.log(`  State: ${data.parsed.info.state}`);
    });
    
    // Get token accounts owned by the owner ATA
    try {
        const ownerAtaTokenAccounts = await rpc.getTokenAccountsByOwner(
            ownerAssociatedAccountAddress,
            { programId: solToken.TOKEN_PROGRAM_ADDRESS }, 
            { encoding: 'jsonParsed' }
        ).send();
        
        console.log('\n=== Owner ATA Token Accounts (Nested) ===');
        ownerAtaTokenAccounts.value.forEach((account, i) => {
            const data = account.account.data;
            console.log(`Nested Account ${i}:`);
            console.log(`  Address: ${account.pubkey}`);
            console.log(`  Mint: ${data.parsed.info.mint}`);
            console.log(`  Amount: ${data.parsed.info.tokenAmount.uiAmount}`);
            console.log(`  State: ${data.parsed.info.state}`);
        });
    } catch (error) {
        console.log('\n=== Owner ATA Token Accounts (Nested) ===');
        console.log('No nested accounts found or error:', error.message);
    }
    
    console.log('\n=== Current Script Addresses ===');
    console.log('Script nested account address:', nestedAssociatedAccountAddress);
    console.log('Script destination address:', currentDestinationAddress);
    console.log('Script owner ATA address:', ownerAssociatedAccountAddress);
    
    console.log('\n=== Verification ===');
    console.log('Does wallet have nested token mint ATA?', 
        getTokenAccountsByOwnerResponse.value.some(acc => 
            acc.account.data.parsed.info.mint === nestedTokenMintAddress
        )
    );
    
    const walletNestedMintATA = getTokenAccountsByOwnerResponse.value.find(acc => 
        acc.account.data.parsed.info.mint === nestedTokenMintAddress
    );
    if (walletNestedMintATA) {
        console.log('Wallet nested mint ATA address:', walletNestedMintATA.pubkey);
        console.log('Does it match script destination?', walletNestedMintATA.pubkey === currentDestinationAddress);
    }
})().catch(console.error);
