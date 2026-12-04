# Notification for Course Registration to Teachers – Task List

- [x] Modify `notificationConstants.js` to add `COURSE_STUDENT_REGISTERED`
- [x] Modify `redisStreamService.js` to add the `COURSE_STUDENT_REGISTERED` strategy
- [x] Modify `orderService.js` to publish the `COURSE_STUDENT_REGISTERED` event to the teacher
- [x] Integrate `NotificationDropdown` and `useNotifications` hook in `TeacherHeader.jsx`
