use std::io::Write;
use std::process::{Command, Stdio};

fn play(input: &str) -> String {
    let mut game = Command::new(env!("CARGO_BIN_EXE_dungeon-1-8"))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .expect("el juego debe arrancar");
    // Si el juego no lee la entrada, la tubería puede estar ya cerrada.
    let _ = game.stdin.take().unwrap().write_all(input.as_bytes());
    let output = game.wait_with_output().unwrap();
    assert!(output.status.success());
    String::from_utf8(output.stdout).unwrap()
}

fn assert_shows(output: &str, expected: &[&str]) {
    for text in expected {
        assert!(output.contains(text), "falta {text:?} en:\n{output}");
    }
}

#[test]
fn weapon_moves_from_chest_to_hero() {
    let output = play("");
    assert_shows(
        &output,
        &[
            "En un cofre hay algo: llave inglesa.",
            "Arma: llave inglesa.",
        ],
    );
}
