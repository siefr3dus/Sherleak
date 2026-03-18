<script>
    const openWS = () => {
        let protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
        let s = new WebSocket(`${protocol}//${location.host}/ws`)
        s.onopen = (e) => {
            console.log(e)
            s.send('Hi')
        }
        s.onerror = (e) => {
            console.error(e)
        }
    }
    
</script>


<?php

if(isset($_GET['1'])){ ?>
<script>
    openWS()
</script>
<?php 
} 
echo "Ok";
?>



