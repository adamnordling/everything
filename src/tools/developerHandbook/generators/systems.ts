import type { GeneratedFile, ScaffolderState } from '../types';

export function generateSystemsFiles(state: ScaffolderState): GeneratedFile[] {
    const hasRust = state.languages.includes('rust');
    const hasGo = state.languages.includes('go');

    // GUARD: Never generate Rust/Go files if neither language is selected
    if (!hasRust && !hasGo) {
        return [];
    }

    const files: GeneratedFile[] = [];
    const isAxum = state.framework === 'axum';
    const isActix = state.framework === 'actix-web';
    const isServer = isAxum || isActix;
    const name = state.projectName;

    if (hasRust && state.archetype !== 'desktop-tauri') {
        files.push({
            path: 'Cargo.toml',
            description: 'Rust Cargo manifest with release LTO optimization',
            badge: 'TOML',
            content: `[package]
name = "${state.projectName}"
version = "0.1.0"
edition = "2021"

[dependencies]
anyhow = "1.0"
${isAxum ? 'axum = "0.8"\n' : ''}${isActix ? 'actix-web = "4"\n' : ''}${isServer ? '' : 'clap = { version = "4.5", features = ["derive"] }\n'}serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
${isActix ? '' : 'tokio = { version = "1.40", features = ["full"] }\n'}
[profile.release]
opt-level = 3
lto = true
codegen-units = 1
panic = "abort"
strip = true`
        });

        const test =
            state.testFramework === 'cargo-test'
                ? `

#[cfg(test)]
mod tests {
    #[test]
    fn it_works() {
        assert_eq!(2 + 2, 4);
    }
}`
                : '';
        const body = isAxum
            ? `use axum::{routing::get, Json, Router};
use serde_json::{json, Value};

async fn health() -> Json<Value> {
    Json(json!({ "status": "online", "service": "${name}" }))
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let app = Router::new().route("/health", get(health));
    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await?;
    println!("${name} listening on :3000");
    axum::serve(listener, app).await?;
    Ok(())
}`
            : isActix
              ? `use actix_web::{get, App, HttpResponse, HttpServer, Responder};

#[get("/health")]
async fn health() -> impl Responder {
    HttpResponse::Ok().json(serde_json::json!({ "status": "online", "service": "${name}" }))
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    println!("${name} listening on :3000");
    HttpServer::new(|| App::new().service(health))
        .bind(("0.0.0.0", 3000))?
        .run()
        .await
}`
              : `use anyhow::Result;
use clap::Parser;

#[derive(Parser, Debug)]
#[command(name = "${name}", version = "0.1.0")]
struct Args {
    #[arg(short, long)]
    verbose: bool,
}

#[tokio::main]
async fn main() -> Result<()> {
    let _args = Args::parse();
    println!("${name} online.");
    Ok(())
}`;
        files.push({
            path: 'src/main.rs',
            description: isServer
                ? `Rust ${isAxum ? 'Axum' : 'Actix Web'} server with health endpoint`
                : 'Rust binary entrypoint with Clap arguments',
            badge: 'Rust',
            content: body + test
        });
    }

    if (hasGo) {
        files.push({
            path: 'go.mod',
            description: 'Go module declaration',
            badge: 'Go',
            content: `module ${state.projectName}\n\ngo 1.23\n`
        });

        files.push({
            path: 'main.go',
            description: 'Go main entrypoint',
            badge: 'Go',
            content: `package main

import "fmt"

func main() {
    fmt.Println("${state.projectName} initialized.")
}`
        });
    }

    return files;
}
