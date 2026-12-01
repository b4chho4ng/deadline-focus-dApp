
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    const contractAddress = "0x292478DC66d6a961E48A0a64BC4da5AaE75a4014";

    const [account] = await ethers.getSigners();

    const focusFund = await ethers.getContractAt(
        "FocusFund",
        contractAddress,
        account
    );

    // Read challenge ID 0
    const challenge = await focusFund.challenges(0);

    console.log("========== CHALLENGE #0 ==========");

    console.log("Creator:", challenge.creator);
    console.log("Verifier:", challenge.verifier);
    console.log("Deposit:", ethers.formatEther(challenge.deposit), "ETH");
    console.log("Deadline:", new Date(Number(challenge.deadline) * 1000).toLocaleString());
    console.log("Status:", challenge.status.toString());
    console.log("Review deadline:", challenge.reviewDeadline.toString());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
