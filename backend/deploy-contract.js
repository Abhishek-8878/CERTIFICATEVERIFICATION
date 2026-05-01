const solc = require("solc");
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

async function main() {
    const contractPath = path.resolve(__dirname, "blockchain", "Certificate.sol");
    console.log(`Reading contract from ${contractPath}`);
    const source = fs.readFileSync(contractPath, "utf8");

    const input = {
        language: "Solidity",
        sources: {
            "Certificate.sol": {
                content: source,
            },
        },
        settings: {
            optimizer: {
                enabled: true,
                runs: 200,
            },
            evmVersion: "paris",
            outputSelection: {
                "*": {
                    "*": ["*"],
                },
            },
        },
    };

    console.log("Compiling contract...");
    const output = JSON.parse(solc.compile(JSON.stringify(input)));

    if (output.errors) {
        output.errors.forEach((err) => {
            console.error(err.formattedMessage);
        });
        const hasError = output.errors.some(err => err.severity === 'error');
        if (hasError) process.exit(1);
    }

    const contractFile = output.contracts["Certificate.sol"]["CertificateRegistry"];
    let bytecode = contractFile.evm.bytecode.object;
    if (!bytecode.startsWith("0x")) {
        bytecode = "0x" + bytecode;
    }
    const abi = contractFile.abi;

    console.log("Contract compiled successfully.");
    console.log(`Bytecode length: ${bytecode.length}`);

    // Connect to local Ganache
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:7545");

    // Use the first account from the node (Ganache)
    // This avoids "insufficient funds" if the hardcoded key doesn't match the current node's accounts
    const signer = await provider.getSigner(0);
    const address = await signer.getAddress();
    console.log(`Deploying from account: ${address}`);

    const factory = new ethers.ContractFactory(abi, bytecode, signer);

    // Explicitly set gas limit to avoid estimateGas issues if any
    const deployTx = await factory.getDeployTransaction();
    console.log("Deploy transaction created");

    const contract = await factory.deploy({ gasLimit: 3000000 });

    console.log("Waiting for deployment...");
    await contract.waitForDeployment();

    const contractAddress = await contract.getAddress();
    console.log(`✅ Contract Deployed at: ${contractAddress}`);

    // Update contract.js
    const contractJsPath = path.resolve(__dirname, "blockchain", "contract.js");
    let contractJsContent = fs.readFileSync(contractJsPath, "utf8");

    // Regex replace the address
    const newContent = contractJsContent.replace(
        /const contractAddress = "0x[a-fA-F0-9]{40}";/,
        `const contractAddress = "${contractAddress}";`
    );

    fs.writeFileSync(contractJsPath, newContent);
    console.log("Updated blockchain/contract.js with new address.");

    // Also save ABI strictly to CertificateABI.json because contract.js imports it
    const abiPath = path.resolve(__dirname, "blockchain", "CertificateABI.json");
    fs.writeFileSync(abiPath, JSON.stringify(abi, null, 2));
    console.log("Updated blockchain/CertificateABI.json");
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
