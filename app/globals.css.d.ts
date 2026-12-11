declare module '*.css' {
  const content: { [className: string]: string }
  export default content
  // Allow side-effect imports (e.g., import './globals.css')
  export = content
}
