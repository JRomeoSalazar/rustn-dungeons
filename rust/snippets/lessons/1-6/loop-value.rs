fn main() {
    let mut steps = 0;
    let exit = loop {
        steps += 1;
        if steps == 4 {
            break steps * 10;
        }
    };
    println!("Salida a {exit} metros");
}
