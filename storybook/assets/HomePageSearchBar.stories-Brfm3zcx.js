import{j as e,Z as n}from"./iframe-BNlXRYEK.js";import{H as a,r as i}from"./plugin-DJKnmxR2.js";import{S as o}from"./Grid-Bmkg7QZS.js";import{w as c}from"./appWrappers-XQZ6DRTO.js";import{m}from"./makeStyles-BQH-pR7l.js";import{s as p}from"./api-BN5xVI4E.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DW20OMCD.js";import"./Plugin-D5GVG6Lh.js";import"./componentData-Bru02pIs.js";import"./useAnalytics-BPj4m5rb.js";import"./useApp-CdUwYFA7.js";import"./index-BV-7PmTv.js";import"./useRouteRef-DX0URz3B.js";import"./WebStorage-B-k2Wmzc.js";import"./useAsync-DA8HnUYN.js";import"./useMountedState-DLgLr_Gd.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DXZ3v7WO.js";import"./useIsomorphicLayoutEffect-BW0YUz3M.js";import"./openLink-AYZy-tfI.js";import"./BUIProvider-e9feyfW7.js";const E={title:"Plugins/Home/Components/SearchBar",decorators:[r=>c(e.jsx(e.Fragment,{children:e.jsx(n,{apis:[[p,{query:()=>Promise.resolve({results:[]})}]],children:e.jsx(r,{})})}),{mountedRoutes:{"/hello-search":i}})],tags:["!manifest"]},t=()=>e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{placeholder:"Search"})})}),d=m(r=>({searchBar:{display:"flex",maxWidth:"60vw",backgroundColor:r.palette.background.paper,boxShadow:r.shadows[1],padding:"8px 0",borderRadius:"50px",margin:"auto"},searchBarOutline:{borderStyle:"none"}})),s=()=>{const r=d();return e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{classes:{root:r.searchBar},InputProps:{classes:{notchedOutline:r.searchBarOutline}},placeholder:"Search"})})})};t.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"CustomStyles"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Grid container justifyContent="center" spacing={6}>
      <Grid container item xs={12} alignItems="center" direction="row">
        <HomePageSearchBar placeholder="Search" />
      </Grid>
    </Grid>;
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  const classes = useStyles();
  return <Grid container justifyContent="center" spacing={6}>
      <Grid container item xs={12} alignItems="center" direction="row">
        <HomePageSearchBar classes={{
        root: classes.searchBar
      }} InputProps={{
        classes: {
          notchedOutline: classes.searchBarOutline
        }
      }} placeholder="Search" />
      </Grid>
    </Grid>;
}`,...s.parameters?.docs?.source}}};const N=["Default","CustomStyles"];export{s as CustomStyles,t as Default,N as __namedExportsOrder,E as default};
