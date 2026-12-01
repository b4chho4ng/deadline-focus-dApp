
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    const contractAddress = "0x292478DC66d6a961E48A0a64BC4da5AaE75a4014";

    const signers = await ethers.getSigners();

    // Account 2 is the verifier
    const verifier = signers[1];

    const focusFund = await ethers.getContractAt(
        "FocusFund",
        contractAddress,
        verifier
    );

    const challengeId = 1;

    console.log("Rejecting challenge...");
    console.log("Verifier:", verifier.address);
    console.log("Challenge ID:", challengeId);

    const tx = await focusFund.rejectChallenge(challengeId);

    console.log("Transaction hash:", tx.hash);

    const receipt = await tx.wait();

    console.log("Transaction confirmed!");
    console.log("Block number:", receipt?.blockNumber);

    // Read updated challenge and creator's lost funds
    const challenge = await focusFund.challenges(challengeId);
    const lostFunds = await focusFund.lostFunds(challenge.creator);

    console.log("New status:", challenge.status.toString());
    console.log("Creator lost funds:", ethers.formatEther(lostFunds), "ETH");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
