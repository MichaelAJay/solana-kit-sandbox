import * as solKit from '@solana/kit';
import * as solMemo from '@solana-program/memo';
import * as solSystem from '@solana-program/system';
import * as solToken from '@solana-program/token';

const config = {
    localUrl: '://localhost'
    devnetUrl: 's://api.devnet.sol'
};

(async () => {
    const rpc = solKit.createSolanaRpc(`http${config.url}`);
    const rpcSubscriptions = solKit.createSolanaRpcSubscriptions(`ws${config.url}`)
})()