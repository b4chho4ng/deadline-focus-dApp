
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
    const signers = await ethers.getSigners();

    const verifier = signers[1];

    console.log("Verifier wallet:", verifier.address);

    const balance = await ethers.provider.getBalance(
        verifier.address
    );

    console.log(
        "Verifier balance:",
        ethers.formatEther(balance),
        "ETH"
    );
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
