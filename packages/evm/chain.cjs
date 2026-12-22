const fs = require("node:fs");
const path = require("node:path");
const solc = require("solc");
const ganache = require("ganache");
const {ethers} = require("ethers");

async function start(port) {
  const input = {
    language: "Solidity",
    sources: {"Attendance.sol": {content: fs.readFileSync(path.join(__dirname,"Attendance.sol"),"utf8")}},
    settings: {outputSelection: {"*":{"*":["abi","evm.bytecode.object"]}}}
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  if(out.errors?.some(e=>e.severity==="error")) throw Error(JSON.stringify(out.errors));
  const {abi,evm} = out.contracts["Attendance.sol"].Attendance;
  const server = ganache.server({chain:{chainId:31337},logging:{quiet:true}});
  await server.listen(port, "127.0.0.1");
  const provider = new ethers.BrowserProvider(server.provider);
  provider.pollingInterval = 100;
  const teacher = await provider.getSigner(0);
  const other = await provider.getSigner(1);
  const factory = new ethers.ContractFactory(abi,evm.bytecode.object,teacher);
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  return {server,contract,teacher,other,abi};
}
module.exports = start;

if (require.main === module) (async()=>{
  const {server,contract,teacher,abi} = await start(8545);
  const address = await contract.getAddress();
  const data = {31337:{Attendance:{address,abi,inheritedFunctions:{},deployedOnBlock:1}}};
  fs.writeFileSync(path.join(__dirname,"../nextjs/contracts/deployedContracts.ts"),
    "export default "+JSON.stringify(data,null,2)+" as const;\n");
  console.log("RPC http://127.0.0.1:8545 | chain 31337 | ETH");
  console.log("Attendance",address,"Teacher",teacher.address);
  console.log("ТОЛЬКО для этой локальной сети. Импорт в тестовый профиль MetaMask:",
    server.provider.getInitialAccounts()[teacher.address.toLowerCase()].secretKey);
})().catch(err=>{console.error(err); process.exit(1)});
