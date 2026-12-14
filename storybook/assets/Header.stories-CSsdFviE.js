import{j as e}from"./iframe-CkqJZGvY.js";import{H as o}from"./Header-CIr2UAnc.js";import{P as p}from"./Page-Csz3ouTB.js";import{H as r}from"./HeaderLabel-BarTBS6I.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-VvQPDST1.js";import"./Box-D09ahxGp.js";import"./styled-CaK7pcxh.js";import"./Grid-DEmIhedq.js";import"./makeStyles-Ckyf9SQk.js";import"./Breadcrumbs-DSRvb3DM.js";import"./index-B9sM2jn7.js";import"./Popover-Ch3eO4OD.js";import"./Modal-55tjZnQE.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DxNtFpfW.js";import"./List-BqXguQr2.js";import"./ListContext-CK9Y5H2g.js";import"./ListItem-r477JF0J.js";import"./Link-BWrr9tCW.js";import"./index-Cz2ax-aX.js";import"./lodash-CIjNhBDi.js";import"./useApp-D3xTIluV.js";import"./index-Du8qmEem.js";import"./useAnalytics-BcWil2qg.js";import"./Page-CWoLS1EL.js";import"./useMediaQuery-Y216UDUh.js";import"./Tooltip-jVjpZTNh.js";import"./Popper-BRg7SU4l.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
