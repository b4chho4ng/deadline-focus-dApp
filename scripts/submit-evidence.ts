
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    const contractAddress = "0x292478DC66d6a961E48A0a64BC4da5AaE75a4014";

    const [creator] = await ethers.getSigners();

    const focusFund = await ethers.getContractAt(
        "FocusFund",
        contractAddress,
        creator
    );

    const challengeId = 1;

    const evidence = "Demo evidence: completed Java programming exercise";
    
    console.log("Submitting evidence...");
    console.log("Creator:", creator.address);
    console.log("Challenge ID:", challengeId);
    console.log("Evidence:", evidence);

    const tx = await focusFund.submitEvidence(
        challengeId,
        evidence
    );

    console.log("Transaction hash:", tx.hash);

    const receipt = await tx.wait();

    console.log("Evidence submitted!");
    console.log("Block number:", receipt?.blockNumber);

    // Read the updated challenge
    const challenge = await focusFund.challenges(challengeId);

    console.log("New status:", challenge.status.toString());
    console.log("Review deadline:", new Date(
        Number(challenge.reviewDeadline) * 1000
    ).toLocaleString());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
