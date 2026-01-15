import { InteractiveLineChart } from './LineCharter.js';
import { ThreeDimensionAuidoCore } from './3DMusicCore.js';
import { Simple3Dvis } from './Simple3Dvis.js';

const DEFAULT_TRAIN_SIZE = 41;
const DURATION_WITH_SPEECH = 2;
const DURATION_WITHOUT_SPEECH = 1.5;
var WHOLE_SINGLE_SOUND_DURATION = DURATION_WITH_SPEECH;

export class StateTimer {
    constructor(audioctx, config) {
        this.audioctx = audioctx;
        this.timer = 0;
        this.time_consume = config.time_duration;
        this.config = config;
        this.stopped = true;
        this.refTime = 0;
        this.previousRef = -9999;
        this.intervalCall;
        this.chart = new InteractiveLineChart();
        this.vis3d = new Simple3Dvis(config, this.trigger_xr_input.bind(this));
        //hard coded here for now
        this.music_core = new ThreeDimensionAuidoCore(3, this.config.audio_config);
        this.totalData = [];
        this.current_counter = 0;
        this.total_num_data = 5;
    }

    init() {
        this.chart.drawChart("default");
        this.vis3d.init();
        this.vis3d.animate()
    }

    get_global_config() {
        return this.config;
    }

    trigger_xr_input() {
        console.log("triggered xr input");
        this.start();
    }

    update_database(data_input) {
        this.chart.drawChart(data_input);
    }

    startAnim(time) {
        // Set left style to a function of time if it is not stopped
        if (!this.stopped) {
            //this.timer = this.get_uniformed_time_elapse();
            if (this.config.unit_based_sample_play === true) {
                this.timer = this.get_time_elapse();
            } else {
                this.timer = this.get_uniformed_time_elapse();
            }
            if (this.timer >= 1) {
                console.log("ready to stop , current time elapse： " + this.timer);
                this.stop();
            } else {
                this.update_loop();
                window.requestAnimationFrame(this.startAnim.bind(this));
            }
        }
    }

    update_loop() {
        if (this.config.audio_config.mode === "spatial" || this.config.audio_config.mode === "pitchpoly") {
            this.totalData = this.chart.trigger_line_movement(this.timer);
            this.totalData.forEach((d, i) => {
                this.process_each_data_point(d, i);
            });
        } else if (this.config.audio_config.mode === "pitchnpan" ||
            this.config.audio_config.mode === "percnpan" ||
            this.config.audio_config.mode === "percnrepeat" ||
            this.config.audio_config.mode === "spatial_simple") {
            //update only the passed time is over a threashold
            if (this.total_num_data === DEFAULT_TRAIN_SIZE) {
                WHOLE_SINGLE_SOUND_DURATION = DURATION_WITH_SPEECH;
            } else {
                WHOLE_SINGLE_SOUND_DURATION = DURATION_WITHOUT_SPEECH;
            }
            if (this.audioctx.now() - this.previousRef > WHOLE_SINGLE_SOUND_DURATION) {
                this.previousRef = this.audioctx.now();
                
                if (this.config.unit_based_sample_play === true) {
                    this.totalData = this.chart.trigger_line_movement(Math.floor(this.timer * this.total_num_data) / this.total_num_data);
                } else {
                    this.totalData = this.chart.trigger_line_movement(this.timer);
                }

                this.totalData.forEach((d, i) => {
                    this.current_counter = this.current_counter + 1;
                    this.process_each_data_point(d, i);
                })
            }
        }

        //spatial 
        this.totalData.forEach((d, i) => {
            if (this.config.audio_config.mode !== "percnrepeat" && this.config.audio_config.mode !== "pitchnpan") {
                //console.log("shouldnt do anytthi");
                this.process_each_pan_data_point(d, i);
            } else if (
                this.config.audio_config.mode === "percnrepeat" ||  this.config.audio_config.mode === "pitchnpan"){
                this.process_static_data_point(d, i);
            }

        })
    }


    trigger_cycle_random_generate(double = false) {
        var temp_list = [];
        // the input list should be :amp frequency, phase, offset, total_number
        var amplitude = Math.random() * 0.75 + 0.25;
        var frequency = Math.random() * 4 + 1;
        var phase = Math.random() * Math.PI * 2;

        if (!double) {
            temp_list = process_list_to_json(generate_sinwave(amplitude, frequency, phase, 0, this.total_num_data), this.config.noise_level);
        } else {
            var amplitude2 = Math.random() * 0.75 + 0.25;
            var frequency2 = Math.random() * 4 + 1;
            var phase2 = Math.random() * Math.PI * 2;
            temp_list = process_list_to_json_two_dataset(generate_sinwave(amplitude, frequency, phase, 0, this.total_num_data), generate_sinwave(amplitude2, frequency2, phase2, 0, this.total_num_data), this.config.noise_level);
        }

        this.chart.process_the_data_draw(temp_list);
    }

    trigger_pulse_random_generate(double = false) {
        var temp_list = [];
        // the input list should be :amp frequency, phase, offset, total_number
        var amplitude = Math.random() * 0.75 + 0.25;
        var frequency = Math.random() * 1 + 0.5;
        var phase = Math.random() * Math.PI * 2;
        if (!double) {
            temp_list = process_list_to_json(generate_pulse_wave(amplitude, frequency, phase, 0, this.total_num_data), this.config.noise_level);
        } else {
            var amplitude2 = Math.random() * 0.75 + 0.25;
            var frequency2 = Math.random() * 1 + 0.5;
            var phase2 = Math.random() * Math.PI * 2;
            temp_list = process_list_to_json_two_dataset(generate_pulse_wave(amplitude, frequency, phase, 0, this.total_num_data), generate_pulse_wave(amplitude2, frequency2, phase2, 0, this.total_num_data), this.config.noise_level);
        }
        this.chart.process_the_data_draw(temp_list);
    }

    trigger_linear_random_generate(double = false) {
        // do the random graph trick
        var list_of_possibilities = ["up_up", "up_down", "down_up", "down_down"];
        //get a random possibility
        var type = list_of_possibilities[Math.floor(Math.random() * list_of_possibilities.length)];
        //type = "up_down";
        if (!double) {
            var temp_list = process_list_to_json(this.retrive_linear_list_based_on_type(type));
        } else {
            var type2 = list_of_possibilities[Math.floor(Math.random() * list_of_possibilities.length)];
            var temp_list = process_list_to_json_two_dataset(this.retrive_linear_list_based_on_type(type), this.retrive_linear_list_based_on_type(type2));
        }
        this.chart.process_the_data_draw(temp_list);
        // call the random graph function
        console.log("type is ", type);
        console.log("type data is ", temp_list);
        return type;
    }


    load_value_of_index(index, method) {
        this.chart.drawChart_by_index(index, method);
    }


    update_config(config) {
        this.stop();
        this.previousRef = -9999;
        this.refTime = 0;

        if (this.music_core == undefined) {
            this.totalData = this.chart.gettotalData();
            console.log("why you are undefined");
            //this.music_core.update_config(config.audio_config);
        }
        this.config = config;
        this.time_consume = config.time_duration;
        this.music_core.dynamic_update_config(config.audio_config);
        this.music_core.init();
        this.vis3d.setConfig(config);
    }

    update_pan(config) {
        this.config = config;
        this.music_core.dynamic_update_config(config.audio_config);
        this.vis3d.update_pan(config);
    }

    process_static_data_point(data_point, index) {
        var temp_index_position = 0.5;
        // TODO this function need to be changed with a mapping function
        if (this.totalData.length !=1){
            temp_index_position = 1 / (this.totalData.length - 1) * index;
        }
        var [x_cord, y_cord, z_cord] =
            value2DtoCartersian(this.config.radius, temp_index_position, this.timer, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);

        //console.log(this.config.radius, temp_index_position, this.timer, -this.config.theta , this.config.theta )
        //console.log(x_cord, y_cord, z_cord);

        var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
        //this.music_core.updatePanTotal(0,0,0);
        //this.music_core.updatePan(index, this.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
    }

    process_each_pan_data_point(data_point, index) {
        var [x_cord, y_cord, z_cord] =
            value2DtoCartersian(this.config.radius, data_point.uniform_value, this.timer, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
        //console.log(data_point);
        var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
        //console.log("processing data pan", temp_coord)
        //update the p
        // an
        //this.music_core.updatePan(index, this.timer, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
    }

    process_each_data_point(data_point, index) {
        function setSpeech() {
            return new Promise(
                function (resolve, reject) {
                    let synth = window.speechSynthesis;
                    let id;
        
                    id = setInterval(() => {
                        if (synth.getVoices().length !== 0) {
                            resolve(synth.getVoices());
                            clearInterval(id);
                        }
                    }, 10);
                }
            )
        }

        let num_lan_mapping = {
            '-10': 'minus-ten',
            '-9': 'minus-nine',
            '-8': 'minus-eight',
            '-7': 'minus-seven',
            '-6': 'minus-six',
            '-5': 'minus-five',
            '-4': 'minus-four',
            '-3': 'minus-three',
            '-2': 'minus-two',
            '-1': 'minus-one',
            '-0': 'zero',
            '0': 'zero',
            '1': 'one',
            '2': 'two',
            '3': 'three',
            '4': 'four',
            '5': 'five',
            '6': 'six',
            '7': 'seven',
            '8': 'eight',
            '9': 'nine',
            '10': 'ten'
        }

        let s = setSpeech();
        s.then((voices) => {
            let utterance = new SpeechSynthesisUtterance(num_lan_mapping[Math.round(data_point.current_value * 10)]);
            utterance.lang = "en-US";
            utterance.rate = 1;
            utterance.pitch = 1;
            utterance.voice = voices[0];
            return new Promise((resolve, reject) => {
                if (this.total_num_data === DEFAULT_TRAIN_SIZE) {
                    speechSynthesis.speak(utterance);
                    setTimeout(() => {
                        resolve();
                    }, 1000);
                } else {
                    resolve();
                }
            })
        }).then(() => {
            if (this.config.audio_config.mode === "spatial") {
                var [x_cord, y_cord, z_cord] =
                    value2DtoCartersian(this.config.radius, this.timer, data_point.uniform_value, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
                var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
    
                this.music_core.playSpatialSound(index, data_point.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                this.vis3d.update_point(index, y_cord * this.config.dynamic_scale, z_cord * this.config.dynamic_scale, -x_cord * this.config.dynamic_scale, data_point.color);
            } else if (this.config.audio_config.mode === "pitchnpan") {
                var temp_index_position = 0.5;
        
                // TODO this function need to be changed with a mapping function
                if (this.totalData.length !=1){
                    temp_index_position = 1 / (this.totalData.length - 1) * index;
                }
                var [x_cord, y_cord, z_cord] =
                    value2DtoCartersian(this.config.radius, temp_index_position, temp_index_position, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
        
                console.log(this.config.radius, temp_index_position, this.timer, -this.config.theta , this.config.theta )
                console.log(x_cord, y_cord, z_cord);
        
                var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
                //this.music_core.updatePan(index, this.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
    
                //console.log(temp_coord)
                //this.music_core.updatePan(index, this.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
    
    
                console.log(x_cord,y_cord,z_cord);
                //console.log(temp_coord);
                this.music_core.playPitchPanSound(index, data_point.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                this.vis3d.update_point(index, y_cord * this.config.dynamic_scale, 0 * this.config.dynamic_scale, -x_cord * this.config.dynamic_scale, data_point.color);
            } else if (this.config.audio_config.mode === "pitchpoly") {
                //console.log("pitchpoly");
                var [x_cord, y_cord, z_cord] =
                    value2DtoCartersian(this.config.radius, data_point.uniform_value, this.timer, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
                var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
    
                this.music_core.playPitchPolySound(index, this.timer, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                this.vis3d.update_point(index, y_cord * this.config.dynamic_scale, z_cord * this.config.dynamic_scale, -x_cord * this.config.dynamic_scale, data_point.color);
            } else if (this.config.audio_config.mode === "percnpan") {
                var [x_cord, y_cord, z_cord] =
                    value2DtoCartersian(this.config.radius, data_point.uniform_value, this.timer, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
                var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
                //console.log(x_cord,y_cord,z_cord);
                //console.log(temp_coord);
                this.music_core.playSpatialSound(index, data_point.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                //this.music_core.playPercuPanSound(index, this.timer, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                this.vis3d.update_point(index, y_cord * this.config.dynamic_scale, 0 * this.config.dynamic_scale, -x_cord * this.config.dynamic_scale, data_point.color);
            } else if (this.config.audio_config.mode === "percnrepeat") {
                var temp_index_position = 1 / (this.totalData.length - 1) * index;
    
                var [x_cord, y_cord, z_cord] =
                    value2DtoCartersian(this.config.radius, temp_index_position, this.timer, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
                var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
                //console.log(x_cord,y_cord,z_cord);
                //console.log(temp_coord);
    
                this.music_core.playPercuRepSound(index, data_point.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                this.vis3d.update_point(index, y_cord * this.config.dynamic_scale, 0 * this.config.dynamic_scale, -x_cord * this.config.dynamic_scale, data_point.color);
            } else if (this.config.audio_config.mode === "percnrepeat") {
                var temp_index_position = 1 / (this.totalData.length - 1) * index;
    
                var [x_cord, y_cord, z_cord] =
                    value2DtoCartersian(this.config.radius, temp_index_position, this.timer, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
                var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
                //console.log(x_cord,y_cord,z_cord);
                //console.log(temp_coord);
    
                this.music_core.playPercuRepSound(index, data_point.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                this.vis3d.update_point(index, y_cord * this.config.dynamic_scale, 0 * this.config.dynamic_scale, -x_cord * this.config.dynamic_scale, data_point.color);
            } else if (this.config.audio_config.mode === "spatial_simple") {
                var temp_index_position = 1 / (this.totalData.length - 1) * index;
    
                var [x_cord, y_cord, z_cord] =
                    value2DtoCartersian(this.config.radius, temp_index_position, this.timer, 0, 1, -this.config.theta / 2, +this.config.theta / 2, 0, 1, -0.5, +0.5);
                var temp_coord = this.vis3d.get_localPoints(x_cord, y_cord, z_cord);
                //console.log(x_cord,y_cord,z_cord);
                //console.log(temp_coord);
    
                this.music_core.playSimpleSynth(index, data_point.uniform_value, temp_coord[1] * this.config.dynamic_scale, temp_coord[0] * this.config.dynamic_scale, temp_coord[2] * this.config.dynamic_scale);
                this.vis3d.update_point(index, y_cord * this.config.dynamic_scale, 0 * this.config.dynamic_scale, -x_cord * this.config.dynamic_scale, data_point.color);
            }
        });
    }

    start() {
        console.log("started");
        console.log(this.audioctx.now());

        this.totalData = this.chart.gettotalData()[0].values;
        this.total_num_data = this.totalData.length;
        this.music_core.audio_config = this.config.audio_config;

        this.timer = 0;
        this.refTime = 0;
        this.stopped = false;
        this.refTime = this.audioctx.now();

        this.chart.trigger_display_lines();
        window.requestAnimationFrame(this.startAnim.bind(this));
        this.vis3d.start_playing_points();
    }

    get_uniformed_time_elapse() {
        return (1 - ((this.time_consume - (this.audioctx.now() - this.refTime)) / this.time_consume));
    }


    get_time_elapse() {
        if (this.total_num_data === DEFAULT_TRAIN_SIZE) {
            WHOLE_SINGLE_SOUND_DURATION = DURATION_WITH_SPEECH;
        } else {
            WHOLE_SINGLE_SOUND_DURATION = DURATION_WITHOUT_SPEECH;
        }
        this.time_consume = WHOLE_SINGLE_SOUND_DURATION * this.total_num_data;
        return this.get_uniformed_time_elapse();
    }

    stop() {
        if (!this.stopped) {
            console.log("stopped");
            this.timer = 0;
            this.stopped = true;
            this.refTime = 0;
            this.previousRef = -9999;
            this.chart.trigger_end_display_lines();
            this.music_core.stopAllSound();
            this.vis3d.stop_playing_points();
        } else {
            console.log("already stopped");
        }

    }

    getState() {
        return this.stopped;
    }

    getTimer() {
        return this.timer;
    }


}




/*
    * in our case, r should be the distance from the center of the cylinder to the point and suppose to be fixed
    * theta should be the angle between the x-axis and the point
*/

