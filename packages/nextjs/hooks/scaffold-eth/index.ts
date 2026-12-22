import { usePublicClient } from "wagmi";
import type {Hash,TransactionReceipt} from "viem";
import config from "~~/scaffold.config";
export * from "./useDeployedContractInfo";
export * from "./useScaffoldReadContract";
export * from "./useScaffoldWriteContract";

export function useSelectedNetwork(_chainId?: number) {
  return config.targetNetworks[0];
}
export function useTransactor(){
  const client=usePublicClient({chainId:31337});
  return async (send:()=>Promise<Hash>,options:{
    blockConfirmations?:number, onBlockConfirmation?:(r:TransactionReceipt)=>void
  })=>{
    if(!client) throw Error("RPC unavailable");
    const hash=await send();
    window.dispatchEvent(new Event("attendance:sent"));
    const receipt=await client.waitForTransactionReceipt({hash,confirmations:options.blockConfirmations??1,timeout:60000});
    if(receipt.status!=="success") throw Error("Reverted");
    options.onBlockConfirmation?.(receipt);
    return hash;
  };
}
