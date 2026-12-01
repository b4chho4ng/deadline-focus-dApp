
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

    const challengeId = 0;

    console.log("Approving challenge...");
    console.log("Verifier:", verifier.address);
    console.log("Challenge ID:", challengeId);

    // Send approval transaction
    const tx = await focusFund.approveChallenge(challengeId);

    console.log("Transaction hash:", tx.hash);

    const receipt = await tx.wait();

    console.log("Transaction confirmed!");
    console.log("Block number:", receipt?.blockNumber);

    // Read updated challenge
    const challenge = await focusFund.challenges(challengeId);

    console.log("New status:", challenge.status.toString());
    console.log(
        "Creator deposit:",
        ethers.formatEther(challenge.deposit),
        "ETH"
    );
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
