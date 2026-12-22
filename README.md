# Overwrapped

**Write a message. Wrap it far too well. Send the link.**

<p align="center">
  <img src="docs/demo.gif" width="360" alt="Three layers of wrapping paper are torn off a parcel by hand until a message appears">
  <br><a href="https://mr-aurevo-x.github.io/overwrapped/"><b>Wrap something for someone</b></a>
</p>

To read you, the other person has to tear through 3, 7 or 12 layers of wrapping paper, by hand. Then they get a button to take revenge.

- Works in the browser, on phones and computers. Nothing to install, no account.
- The paper really tears: it peels, crumples, sticks to the tape and falls.
- No server and no tracking. The message is stored in the link itself, after the `#`, so **anyone who has the link can read it**. Don't put secrets in it.
- In a hurry, or can't drag? *Open it without tearing* gives you the message.
- English and French.

## Run it

It is a plain web page: no build, no dependencies. With [Node.js](https://nodejs.org) 22 or later:

```
npm start
npm test
```

## How it works

The paper is a mesh of about a thousand triangles, glued to the parcel. Pulling stretches it. Where it stretches too much, either the glue gives way and the paper peels, or a point splits in two and the paper rips. Tape is simply stronger glue on stronger paper. See [`js/paper.js`](js/paper.js).

## License

MIT
