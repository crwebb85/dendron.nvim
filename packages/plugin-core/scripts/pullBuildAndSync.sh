
#!/bin/bash
./scripts/prep.sh
npm install --legacy-peer-deps --workspace=@dendronhq/plugin-core
./scripts/pack_and_install.sh 2>&1 | tee /tmp/out.txt
./sync_static.sh
./scripts/pack_and_install.sh 2>&1 | tee /tmp/out.txt