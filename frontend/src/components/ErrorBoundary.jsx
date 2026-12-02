import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="container" style={{ paddingTop: 60 }}>
          <div className="liquid-card">
            <h2>Something went wrong in the UI</h2>
            <p className="muted">{this.state.error.message}</p>
            <button
              className="m-btn primary"
              onClick={() => {
                localStorage.removeItem("siskanri_token");
                localStorage.removeItem("siskanri_demo");
                window.location.hash = "#/";
                window.location.reload();
              }}
            >
              Reset & Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
