/* Child-view router for the persistent refactored application shell. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkAppRouter = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  function normalRoute(value, fallback) {
    value = String(value || "").replace(/^#/, "").replace(/^\//, "");
    return value || fallback;
  }
  function create(options) {
    options = options || {};
    var shell = options.shell;
    var browser = options.browser || window;
    var audio = options.audio || null;
    var onRouteChange = typeof options.onRouteChange === "function" ? options.onRouteChange : null;
    var canNavigate = typeof options.canNavigate === "function" ? options.canNavigate : null;
    var defaultRoute = options.defaultRoute || "home";
    var routes = options.routes || {journey: "journey-map", battle: "battle"};
    var current = null;
    if (!shell) throw new Error("Fink app router requires a shell element");
    /*
     * The selected-destination marker belongs to the primary navigation only.
     * The shell also holds in-page links (mode cards, "back to ..." controls)
     * that use the same data-app-route attribute; marking those as selected
     * would make a back button glow like the active destination. The
     * navigation element is preferred when the shell has one.
     */
    function selectionRoot() {
      if (typeof shell.querySelector !== "function") return shell;
      var navigation = shell.querySelector("nav");
      if (navigation && typeof navigation.querySelectorAll === "function" &&
          navigation.querySelectorAll("[data-app-route]").length) return navigation;
      return shell;
    }
    function updateSelection(route) {
      Array.prototype.forEach.call(selectionRoot().querySelectorAll("[data-app-route]"), function(link) {
        var target = link.getAttribute("data-app-route");
        // A destination is selected when its route matches exactly. The only shared
        // view is Help/About: both the "about" and "privacy" routes display the
        // same help view, so both icons stay selected when that view is active.
        var selected = target === route ||
          (target === "help" && (route === "about" || route === "privacy" || route === "help"));
        if (link.classList && typeof link.classList.toggle === "function") link.classList.toggle("is-selected", selected);
        if (typeof link.setAttribute === "function") { if (selected) link.setAttribute("aria-current", "page"); else if (typeof link.removeAttribute === "function") link.removeAttribute("aria-current"); }
      });
    }
    function show(route) {
      var destination = routes[route];
      if (!destination) return false;
      var view = typeof destination === "string" ? destination : destination.view;
      var scene = typeof destination === "string" ? destination : destination.scene;
      Array.prototype.forEach.call(shell.querySelectorAll("[data-app-view]"), function(element) {
        var active = element.getAttribute("data-app-view") === view;
        element.hidden = !active;
        element.setAttribute("aria-hidden", active ? "false" : "true");
      });
      current = route;
      updateSelection(route);
      if (typeof window !== "undefined") {
        window.FinkDiagnosticTrace = window.FinkDiagnosticTrace || [];
        window.FinkDiagnosticTrace.push({at: new Date().toISOString(), event: "route", route: route});
        if (window.FinkDiagnosticTrace.length > 40) window.FinkDiagnosticTrace.shift();
      }
      if (audio && scene) audio.activateScene(scene);
      if (onRouteChange) onRouteChange(route);
      return true;
    }
    function routeFromLocation() { return normalRoute(browser.location && browser.location.hash, defaultRoute); }
    function navigate(route, replace) {
      route = normalRoute(route, defaultRoute);
      if (!routes[route]) route = defaultRoute;
      if (canNavigate) {
        var allowed = canNavigate(route, {current: current, replace: !!replace});
        if (allowed === false) return false;
        if (typeof allowed === "string") {
          var redirected = normalRoute(allowed, defaultRoute);
          if (routes[redirected]) route = redirected;
        }
      }
      if (!show(route)) return false;
      if (browser.history) {
        var url = "#" + route;
        if (replace) browser.history.replaceState({finkRoute: route}, "", url);
        else browser.history.pushState({finkRoute: route}, "", url);
      }
      return true;
    }
    function onPopState() { navigate(routeFromLocation(), true); }
    function start() {
      Array.prototype.forEach.call(shell.querySelectorAll("[data-app-route]"), function(link) {
        link.addEventListener("click", function(event) { event.preventDefault(); navigate(link.getAttribute("data-app-route")); });
      });
      if (typeof shell.addEventListener === "function") shell.addEventListener("click", function(event) {
        var button = event.target.closest && event.target.closest("button, a");
        if (!button || button.hasAttribute("data-app-route") || button.closest(".game_board_shell")) return;
        var context = button.closest(".refactor_game_actions, .refactor_info_actions, .refactor_audio_choices, .refactor_info_card");
        if (!context) return;
        Array.prototype.forEach.call(context.querySelectorAll("button.is-selected, a.is-selected"), function(item) { item.classList.remove("is-selected"); });
        button.classList.add("is-selected");
      });
      browser.addEventListener("popstate", onPopState);
      navigate(routeFromLocation(), true);
      return current;
    }
    function destroy() { browser.removeEventListener("popstate", onPopState); }
    return {start: start, navigate: navigate, current: function() { return current; }, destroy: destroy};
  }
  return {create: create, normalRoute: normalRoute};
});
