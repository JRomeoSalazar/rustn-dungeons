fn main() {
    let rope = String::from("cuerda");
    burn(rope);
    println!("Me queda la {rope}");
}

fn burn(item: String) {
    println!("Arde la {item}");
}
