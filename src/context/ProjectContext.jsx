import { createContext, useState, useEffect } from "react";
import { getProjects, createProject } from "../services/projectService";

export const ProjectContext = createContext();

export const ProjectProvider = ({ children }) => {
  const [projects, setProjects] = useState([]);

  const fetchProjects = async () => {
    try {
      const res = await getProjects();
      setProjects(res.data);
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  };

  const addProject = async (data) => {
    try {
      await createProject(data);
      fetchProjects();
    } catch (error) {
      console.error("Error creating project:", error);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      fetchProjects();
    }
  }, []);

  return (
    <ProjectContext.Provider value={{ projects, addProject }}>
      {children}
    </ProjectContext.Provider>
  );
};