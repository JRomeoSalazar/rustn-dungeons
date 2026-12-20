use std::io::Write;
use std::process::{Command, Stdio};

fn play(input: &str) -> String {
    let mut game = Command::new(env!("CARGO_BIN_EXE_dungeon-1-11"))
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
fn defeats_boss_by_attacking() {
    let output = play("\n\n\ndescansar\natacar\natacar\natacar\natacar\n");
    assert_shows(
        &output,
        &[
            "Vida al máximo",
            "¡Victoria! Sales de la mina con tu llave inglesa al rojo.",
        ],
    );
}

#[test]
fn paying_gives_the_weapon_away() {
    let output = play("Ada\n\n\n\npagar\n");
    assert_shows(
        &output,
        &[
            "Ada baja",
            "se guarda tu llave inglesa al rojo",
            "manos vacías",
        ],
    );
}

#[test]
fn attacking_without_resting_loses() {
    let output = play("\n\n\n\natacar\natacar\natacar\natacar\n");
    assert_shows(&output, &["El farol se apaga"]);
}

#[test]
fn closed_input_still_ends_the_game() {
    let output = play("");
    assert_shows(&output, &["manos vacías"]);
}

#[test]
fn unknown_commands_are_rejected() {
    let output = play("\n\n\n\nbailar\npagar\n");
    assert_shows(&output, &["Orden desconocida"]);
}
