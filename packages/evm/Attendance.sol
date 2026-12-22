// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract Attendance {
    enum Status { Unmarked, Present, Absent }

    address public immutable teacher;
    // Student numbers run from 1 to 12 in this group.
    mapping(uint32 => Status[12]) private lessons;

    event AttendanceChanged(
        uint32 indexed lessonId, uint8 indexed studentId,
        Status previous, Status current, address indexed author
    );

    constructor() {
        teacher = msg.sender;
    }

    function getLesson(uint32 lessonId) external view returns (Status[12] memory) {
        require(lessonId > 0, "Invalid lesson");
        return lessons[lessonId];
    }

    function mark(uint32 lessonId, uint8 studentId, bool present) external {
        require(msg.sender == teacher, "Teacher only");
        require(lessonId > 0, "Invalid lesson");
        require(studentId >= 1 && studentId <= 12, "Invalid student");

        uint8 index = studentId - 1;
        Status previous = lessons[lessonId][index];
        Status current = present ? Status.Present : Status.Absent;
        require(previous != current, "Already marked");
        lessons[lessonId][index] = current;
        emit AttendanceChanged(lessonId, studentId, previous, current, msg.sender);
    }
}
