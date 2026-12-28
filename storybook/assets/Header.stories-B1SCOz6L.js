import{j as e}from"./iframe-CCmbtHkd.js";import{H as o}from"./Header-DDQ3vfPC.js";import{P as p}from"./Page-DKUAKcXw.js";import{H as r}from"./HeaderLabel-DphPR1sj.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CRQoHDsG.js";import"./Box-8pIwo5zj.js";import"./styled-B-PzB-WI.js";import"./Grid-50IFksx-.js";import"./makeStyles-js4Y9p03.js";import"./Breadcrumbs-BqnZsW32.js";import"./index-B9sM2jn7.js";import"./Popover-D_gRnqu4.js";import"./Modal-BHJzU4UT.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-Bw78hnhL.js";import"./List-C1H_sfXE.js";import"./ListContext-CHp8u9A9.js";import"./ListItem-Be38Fh1G.js";import"./Link-nyPAt9r0.js";import"./index-mE4K84wM.js";import"./lodash-BbT_vlFs.js";import"./useApp-4YkUv3BD.js";import"./index-BcpZDzK2.js";import"./useAnalytics--U83tD0T.js";import"./Page-0uZVab2K.js";import"./useMediaQuery-HoYdoU7x.js";import"./Tooltip-DSCsnZuR.js";import"./Popper-BQta1x6R.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
