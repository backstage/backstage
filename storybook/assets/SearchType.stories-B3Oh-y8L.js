import{aK as h,aL as y,aM as T,aN as x,Y as S,j as e,P as _,Z as V}from"./iframe-C4wVI7WI.js";import{M as j}from"./MenuBook-Cfu4BQ8g.js";import{S as u}from"./SearchType-BxKWwBuH.js";import{s as g,M as P}from"./api-DS4dQLWm.js";import{S as R}from"./SearchContext-DuouStvs.js";import{S as m}from"./Grid-B1iFVq5z.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-qupHDX_r.js";import"./useAsync-By6Dd0Eu.js";import"./useMountedState-BUMTQDvD.js";import"./translation-CW4iudW8.js";import"./Box-BPvSxl3Z.js";import"./styled-BBmScHmt.js";import"./AccordionDetails-BfAd8j2v.js";import"./index-B9sM2jn7.js";import"./Collapse-D9xp4bdC.js";import"./List-Bz1vPQHx.js";import"./ListContext-tfaB7FmM.js";import"./Separator-DtL_Hm6U.js";import"./Separator-IroVc6Qf.js";import"./utils-ewblzD25.js";import"./useObjectRef-uwqfHyYc.js";import"./filterDOMProps-QGhhLGBE.js";import"./openLink-DZkKvTMJ.js";import"./CollectionBuilder-WGPjDjFN.js";import"./Hidden-bWly5PMe.js";import"./ListItem-D9KNCdYQ.js";import"./ListItemIcon-D25-KUNa.js";import"./ListItemText-DaJbmZef.js";import"./makeStyles-iMECJnm3.js";import"./Tabs-Cd_eLddm.js";import"./KeyboardArrowRight-CsLMJeJo.js";import"./FormLabel-C_rXs7yD.js";import"./formControlState-B4wt0b1e.js";import"./InputLabel-c6SChTHz.js";import"./Select-BjKwIEdx.js";import"./Popover-CXFYb-i2.js";import"./Modal-CBLD3AaM.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-DzM0m-sR.js";import"./MenuItem-XrpLIc73.js";import"./Checkbox-BEs7tz2t.js";import"./SwitchBase-C7uYnVxP.js";import"./Chip-Drl9r8Ak.js";import"./useAnalytics-B03YpC9o.js";import"./lodash-CigJWeEn.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const Re=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Re as __namedExportsOrder,Pe as default};
