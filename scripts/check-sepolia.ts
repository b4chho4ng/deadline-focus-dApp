
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    const contractAddress = "0x292478DC66d6a961E48A0a64BC4da5AaE75a4014";

    // Connect to the deployed FocusFund contract
    const focusFund = await ethers.getContractAt(
        "FocusFund",
        contractAddress
    );

    // Read public state variables
    const admin = await focusFund.admin();
    const nextChallengeId = await focusFund.nextChallengeId();
    const charityPool = await focusFund.charityPool();

    console.log("========== FOCUSFUND ON SEPOLIA ==========");
    console.log("Contract address:", contractAddress);
    console.log("Admin:", admin);
    console.log("Next challenge ID:", nextChallengeId.toString());
    console.log("Charity pool:", ethers.formatEther(charityPool), "ETH");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
