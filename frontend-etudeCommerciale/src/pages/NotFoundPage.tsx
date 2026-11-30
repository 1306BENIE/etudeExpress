import React from "react";
import { Link } from "react-router-dom";
import { Home, FileText } from "lucide-react";

const NotFoundPage: React.FC = () => (
  <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-gradient-to-br from-[#FBE3DA] via-white to-[#FBE3DA]">
    <div className="text-center max-w-lg">
      <p className="text-7xl font-bold text-[#751F20] mb-4">404</p>
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Page introuvable</h1>
      <p className="text-gray-600 mb-8">
        La page que vous cherchez n'existe pas ou a été déplacée.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link
          to="/"
          className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#751F20] text-white font-medium hover:bg-[#5a1618] transition-colors"
        >
          <Home className="w-5 h-5 mr-2" />
          Retour à l'accueil
        </Link>
        <Link
          to="/business-plan"
          className="inline-flex items-center justify-center px-5 py-3 rounded-lg border border-[#751F20]/30 text-[#751F20] font-medium hover:bg-[#751F20]/5 transition-colors"
        >
          <FileText className="w-5 h-5 mr-2" />
          Créer mon business plan
        </Link>
      </div>
    </div>
  </div>
);

export default NotFoundPage;
