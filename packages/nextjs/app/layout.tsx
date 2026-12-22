"use client";
import {WagmiProvider, createConfig, injected, http} from "wagmi";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import scaffold from "~~/scaffold.config";
import "./style.css";

const config=createConfig({
  chains:scaffold.targetNetworks, connectors:[injected({target:"metaMask"})],
  transports:{31337:http("http://127.0.0.1:8545")}, ssr:true,
  pollingInterval:scaffold.pollingInterval, multiInjectedProviderDiscovery:false
});
const client=new QueryClient();
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="ru"><body><WagmiProvider config={config}>
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  </WagmiProvider></body></html>;
}
