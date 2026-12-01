import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    console.log("Deploying FocusFund to Sepolia...");

    const focusFund = await ethers.deployContract("FocusFund");

    await focusFund.waitForDeployment();

    const contractAddress = await focusFund.getAddress();

    console.log("FocusFund deployed successfully!");
    console.log("Contract address:", contractAddress);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
