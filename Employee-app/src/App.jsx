import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Home from './components/Home';
import Employee from './components/Employee';
import Category from './components/Category';
import Profile from './components/Profile';
import AddCategory from './components/AddCategory';
import AddEmp from './components/AddEmp';
import Start from './components/Start';
import Emplogin from './components/Emplogin';
import Empdashboard from './components/EmployeeDashboard/Empdashboard';
import EmpProfile from './components/EmployeeDashboard/EmpProfile';
import EmpAttendance from './components/EmployeeDashboard/EmpAttendance';
import EmpLogout from './components/EmployeeDashboard/EmpLogout';
import EmpTasks from './components/EmployeeDashboard/EmpTasks';
import EmpLeaves from "./components/EmployeeDashboard/EmpLeaves";
import LeaveApproval from "./components/Admin/LeaveApproval";

const App = () => {
  return (
    <Routes>

      <Route path='/' element={<Start/>}/>       
      <Route path='/adminlogin' element={<Login />} ></Route>
     


       <Route path='/employeelogin' element={<Emplogin />} />
     

       <Route path='/employeedashboard' element={<Empdashboard/>} >
        <Route path='profile/:id' element={<EmpProfile/>} />
     
    
    <Route path='attendance' element={<EmpAttendance/>} />
    <Route path='tasks' element={<EmpTasks/>} />
    <Route path='leaves' element={<EmpLeaves/>} />
    <Route path='logout' element={<EmpLogout/>} />

       
       </Route>
      
       
      <Route path='/dashboard' element={<Dashboard />}>
        <Route index element={<Home />} /> {/* default page */}
        <Route path='employee' element={<Employee />} />
        <Route path='category' element={<Category />} /> {/* Category list */}
        <Route path='category/add_category' element={<AddCategory />} />
        <Route path='employee/add_employee' element={<AddEmp/>} />
        <Route path='profile' element={<Profile />} />
         <Route path="leaveapproval" element={<LeaveApproval />} />
      </Route>
    </Routes>
  );
};

export default App;
