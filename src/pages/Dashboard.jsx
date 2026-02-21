import { useContext } from "react";
import { ProjectContext } from "../context/ProjectContext";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const { projects } = useContext(ProjectContext);

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-xl p-8">
        <h2 className="text-3xl font-bold mb-6 text-slate-800">
          Dashboard
        </h2>

        <div className="space-y-4">
          {projects.length === 0 ? (
            <p className="text-gray-500">No projects available.</p>
          ) : (
            projects.map((project) => (
              <div
                key={project._id}
                className="p-4 border rounded-lg hover:shadow-md transition"
              >
                <Link
                  to={`/project/${project._id}`}
                  className="text-lg font-semibold text-indigo-600 hover:underline"
                >
                  {project.name}
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}