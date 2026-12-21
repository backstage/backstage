import{j as e}from"./iframe-BtvOo3VJ.js";import{H as o}from"./Header-DpRXJlMt.js";import{P as p}from"./Page-CKhPgg6f.js";import{H as r}from"./HeaderLabel-DvjOHZk7.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-BTt3QmaE.js";import"./Box-BjWU-mET.js";import"./styled-Bb6o9QIt.js";import"./Grid-bbspS7Yu.js";import"./makeStyles-DjdqxF1h.js";import"./Breadcrumbs-Mztl_2IG.js";import"./index-B9sM2jn7.js";import"./Popover-CAPgTHTq.js";import"./Modal-BivuGSOy.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-opGQlGr5.js";import"./List-BKaInF8G.js";import"./ListContext-yu5jyXor.js";import"./ListItem-DJzclcwB.js";import"./Link-DuzQegch.js";import"./index-BxIQf1PS.js";import"./lodash-D86qO5CC.js";import"./useApp-BlgU15Pb.js";import"./index-CRhF2GZ1.js";import"./useAnalytics-CweZcKfC.js";import"./Page-OulylTjc.js";import"./useMediaQuery-Bw05xPZE.js";import"./Tooltip-D2hUu2Gk.js";import"./Popper-eLV5cbxG.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
