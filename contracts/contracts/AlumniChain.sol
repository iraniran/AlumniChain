// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract AlumniChain {
    struct Member {
        address addr;
        string name;
        string cohort;
        string bio;
        uint256 vouches;
        bool verified;
        uint256 joinedAt;
    }

    address public admin;
    Member[] public members;
    mapping(address => bool) public isMember;
    mapping(address => uint256) public memberId;
    mapping(uint256 => mapping(address => bool)) public hasVouched;

    constructor() { admin = msg.sender; }

    function register(string calldata name, string calldata cohort, string calldata userBio) external returns (uint256) {
        require(!isMember[msg.sender], "Already member");
        uint256 id = members.length;
        members.push(Member(msg.sender, name, cohort, userBio, 0, false, block.timestamp));
        isMember[msg.sender] = true;
        memberId[msg.sender] = id;
        return id;
    }

    function vouch(uint256 id) external {
        require(isMember[msg.sender], "Not a member");
        require(!hasVouched[id][msg.sender], "Already vouched");
        require(members[id].addr != msg.sender, "Can't vouch self");
        hasVouched[id][msg.sender] = true;
        members[id].vouches++;
        if (members[id].vouches >= 3) members[id].verified = true;
    }

    function verify(uint256 id) external {
        require(msg.sender == admin, "Not admin");
        members[id].verified = true;
    }

    function getMember(uint256 id) external view returns (Member memory) { return members[id]; }
    function totalMembers() external view returns (uint256) { return members.length; }
}
