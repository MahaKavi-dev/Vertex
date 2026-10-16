import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Atom,
  FlaskConical,
  Search,
  X,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import {
  EXPERIMENT_CATEGORIES,
  EXPERIMENT_REGISTRY,
  type ExperimentDefinition,
  type ExperimentCategory,
  type ExperimentDifficulty,
} from "../../modules/experiments/experimentRegistry";
import { experimentScenarioRegistry } from "../../physics/scenarios/scenarioRegistry";

import ExperimentCard from "./components/ExperimentCard";
import "./Experiments.css";

type SortOption = "recommended" | "name_asc" | "difficulty_asc";
type StatusFilterOption = "all" | "available" | "coming_soon";

export default function Experiments() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ExperimentCategory | "all">("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<ExperimentDifficulty | "all">("all");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilterOption>("all");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");

  // Reset all filters helper
  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedDifficulty("all");
    setSelectedStatus("all");
    setSortBy("recommended");
  };

  const isFiltered =
    searchQuery.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedDifficulty !== "all" ||
    selectedStatus !== "all" ||
    sortBy !== "recommended";

  // Filter & Sort Logic
  const filteredExperiments = useMemo(() => {
    return EXPERIMENT_REGISTRY.filter((exp: ExperimentDefinition) => {
      // Search query matching
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = exp.name.toLowerCase().includes(query);
        const matchesDesc = exp.description.toLowerCase().includes(query);
        const matchesCategory = exp.categoryName.toLowerCase().includes(query);

        if (!matchesName && !matchesDesc && !matchesCategory) {
          return false;
        }
      }

      // Category matching
      if (selectedCategory !== "all" && exp.category !== selectedCategory) {
        return false;
      }

      // Difficulty matching
      if (selectedDifficulty !== "all" && exp.difficulty !== selectedDifficulty) {
        return false;
      }

      // Status matching
      if (selectedStatus === "available") {
        const isConnected =
          experimentScenarioRegistry.has(exp.id) ||
          exp.status === "connected" ||
          exp.simulator.available === true;
        if (!isConnected) return false;
      } else if (selectedStatus === "coming_soon") {
        const isConnected =
          experimentScenarioRegistry.has(exp.id) ||
          exp.status === "connected" ||
          exp.simulator.available === true;
        if (isConnected) return false;
      }

      return true;
    }).sort((a: ExperimentDefinition, b: ExperimentDefinition) => {
      if (sortBy === "name_asc") {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "difficulty_asc") {
        const rank = { beginner: 1, intermediate: 2, advanced: 3 };
        return rank[a.difficulty] - rank[b.difficulty];
      }
      // Default: recommended order
      return a.order - b.order;
    });
  }, [searchQuery, selectedCategory, selectedDifficulty, selectedStatus, sortBy]);

  // Determine whether to show grouped categories or a single filtered grid
  const showGroupedCategories =
    selectedCategory === "all" &&
    !searchQuery.trim() &&
    selectedDifficulty === "all" &&
    selectedStatus === "all" &&
    sortBy === "recommended";

  return (
    <div className="experiments-page">
      <main className="experiments-container">
        {/* BACK NAVIGATION */}
        <Link to="/physics" className="experiments-back">
          <ArrowLeft size={15} />
          Physics Laboratory
        </Link>

        {/* HERO HEADER */}
        <header className="experiments-header">
          <div className="experiments-header-main">
            <span className="experiments-eyebrow">
              <FlaskConical size={14} />
              PHYSICS LABORATORY
            </span>

            <h1>Explore Physics Experiments</h1>

            <p>
              Choose an experiment, explore the concept, and learn by doing with interactive 3D simulations.
            </p>
          </div>

          <div className="experiments-count">
            <Atom size={18} />
            <strong>{EXPERIMENT_REGISTRY.length}</strong>
            <span>total experiments</span>
          </div>
        </header>

        {/* SEARCH & FILTERS BAR */}
        <section className="experiments-controls-section">
          {/* SEARCH INPUT */}
          <div className="search-bar-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search experiments by name, description, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
              aria-label="Search experiments"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="search-clear-btn"
                aria-label="Clear search query"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* CATEGORIES PILLS BAR */}
          <nav className="categories-pills-bar" aria-label="Experiment Categories Filter">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`category-pill ${selectedCategory === "all" ? "active" : ""}`}
            >
              <span>All Experiments</span>
              <span className="pill-count">{EXPERIMENT_REGISTRY.length}</span>
            </button>

            {EXPERIMENT_CATEGORIES.map((cat) => {
              const catCount = EXPERIMENT_REGISTRY.filter((e) => e.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id as ExperimentCategory)}
                  className={`category-pill ${selectedCategory === cat.id ? "active" : ""}`}
                >
                  <span>{cat.name}</span>
                  <span className="pill-count">{catCount}</span>
                </button>
              );
            })}
          </nav>

          {/* SECONDARY CONTROLS (DIFFICULTY, STATUS, SORT) */}
          <div className="secondary-controls-bar">
            <div className="filter-group">
              <span className="filter-label">
                <SlidersHorizontal size={13} />
                Filters:
              </span>

              {/* Difficulty Select */}
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as ExperimentDifficulty | "all")}
                className="control-select"
                aria-label="Filter by Difficulty"
              >
                <option value="all">All Difficulties</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>

              {/* Status Select */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as StatusFilterOption)}
                className="control-select"
                aria-label="Filter by Simulator Availability"
              >
                <option value="all">All Availability</option>
                <option value="available">Available (Simulator Ready)</option>
                <option value="coming_soon">Coming Soon</option>
              </select>
            </div>

            <div className="sort-group">
              <span className="filter-label">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="control-select"
                aria-label="Sort Experiments"
              >
                <option value="recommended">Recommended (Registry Order)</option>
                <option value="name_asc">Name (A - Z)</option>
                <option value="difficulty_asc">Difficulty (Low to High)</option>
              </select>

              {isFiltered && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="reset-filters-btn"
                  aria-label="Reset all filters"
                >
                  <RotateCcw size={13} />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* RESULTS GRID AREA */}
        <section className="experiments-results-area">
          {/* EMPTY STATE */}
          {filteredExperiments.length === 0 ? (
            <div className="empty-results-card">
              <div className="empty-icon-wrapper">
                <Search size={32} />
              </div>
              <h3>No Experiments Found</h3>
              <p>
                We couldn't find any experiments matching your search query or filter combination.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="reset-filters-action"
              >
                <RotateCcw size={15} />
                Clear All Filters
              </button>
            </div>
          ) : showGroupedCategories ? (
            /* HYBRID MODE: GROUPED BY CATEGORIES */
            <div className="experiments-categories-list">
              {EXPERIMENT_CATEGORIES.map((category, categoryIndex) => {
                const experiments = EXPERIMENT_REGISTRY.filter(
                  (experiment) => experiment.category === category.id
                );

                return (
                  <section key={category.id} className="experiment-category-section">
                    <div className="experiment-category-header">
                      <div className="experiment-category-title">
                        <span className="experiment-category-number">
                          {String(categoryIndex + 1).padStart(2, "0")}
                        </span>

                        <div>
                          <h2>{category.name}</h2>
                          <p>
                            {experiments.length}{" "}
                            {experiments.length === 1 ? "experiment" : "experiments"}
                          </p>
                        </div>
                      </div>

                      <span className="experiment-category-line" />
                    </div>

                    <div className="experiment-grid">
                      {experiments.map((experiment) => (
                        <ExperimentCard key={experiment.id} experiment={experiment} />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            /* FILTERED MODE: SINGLE FILTERED GRID */
            <div className="filtered-grid-wrapper">
              <div className="filtered-results-header">
                <span className="filtered-count-badge">
                  <Sparkles size={14} />
                  Showing {filteredExperiments.length}{" "}
                  {filteredExperiments.length === 1 ? "experiment" : "experiments"}
                </span>
              </div>

              <div className="experiment-grid">
                {filteredExperiments.map((experiment) => (
                  <ExperimentCard key={experiment.id} experiment={experiment} />
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}