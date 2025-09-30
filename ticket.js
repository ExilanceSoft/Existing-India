const fs = require("fs");
const os = require("os");
const path = require("path");

const data = fs.readFileSync('package.json','utf8');
console.log(data);

fs.readFile('package.json','utf8',(err,data) => {
    if(err){
        console.log('Error reading File',err);
        return;
    }
    console.log(data);
});

console.log('Current directory:',__dirname);
console.log('Current File:', __filename);
console.log('Join paths',path.join(__dirname,'files',
    'data.txt'
));

console.log('Os platform')
