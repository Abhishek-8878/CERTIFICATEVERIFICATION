const { ethers } = require("ethers");
const abi = require("./CertificateABI.json");

/* ⛓️ BLOCKCHAIN CONFIGURATION */
/* ⛓️ BLOCKCHAIN CONFIGURATION */
// We default to Ganache (7545) as it is the most common local setup.
const provider = new ethers.JsonRpcProvider("http://127.0.0.1:7545");

// 1. View-Only Contract (Provider)
const contractAddress = "0x01DFC4BfA66f142B9df7EA0bDdB9f1fbb5f2b835";

const contract = new ethers.Contract(
  contractAddress,
  abi,
  provider
);

// 2. Signer-Enabled Contract (Async)
async function getContractRW() {
  const signer = await provider.getSigner();
  return new ethers.Contract(contractAddress, abi, signer);
}

console.log("🛠️ Blockchain Interface Initialized (Targeting 127.0.0.1:7545)");

module.exports = { contract, getContractRW };
