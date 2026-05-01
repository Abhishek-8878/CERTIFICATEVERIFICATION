// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract CertificateRegistry {
    event CertificateIssued(string certificateId, bytes32 certificateHash, address issuer);

    mapping(string => bytes32) private certificates;
    mapping(string => bool) public revoked; // ✅ New mapping for revocation

    event CertificateRevoked(string certificateId, address revoker);

    function issueCertificate(string memory _certificateId, bytes32 _certificateHash) public {
        certificates[_certificateId] = _certificateHash;
        emit CertificateIssued(_certificateId, _certificateHash, msg.sender);
    }

    function revokeCertificate(string memory _certificateId) public {
        revoked[_certificateId] = true;
        emit CertificateRevoked(_certificateId, msg.sender);
    }

    function verifyCertificate(string memory _certificateId, bytes32 _certificateHash) public view returns (bool) {
        if (revoked[_certificateId]) {
            return false; // ❌ Return false if revoked
        }
        return certificates[_certificateId] == _certificateHash;
    }

    function isRevoked(string memory _certificateId) public view returns (bool) {
        return revoked[_certificateId];
    }
}
