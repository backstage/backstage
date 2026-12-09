import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CUQXiXDc.js";import{T as y}from"./TestRouter-DK9NC0C3.js";import{P as l}from"./PluginHeader-fuucdMdA.js";import{C as p}from"./Container-D45wYqc4.js";import{T as t}from"./Text-B2RJyyz6.js";import{B as j}from"./BUIProvider-DMlbhjXl.js";import"./preload-helper-PPVm8Dsz.js";import"./index-YXgyibvs.js";import"./index-Cza6bXNi.js";import"./utils-BBP819Ef.js";import"./useObjectRef-dBJURrSR.js";import"./useCollection-xJDDt5Zj.js";import"./useFocusRing-C5owfsOC.js";import"./Hidden-DNavN75L.js";import"./keyboard-CuWYVijM.js";import"./getMetaValue-7iKoEEAx.js";import"./FocusScope-0sufgw9H.js";import"./useEvent-CAJadrIo.js";import"./I18nProvider-C8KehtUU.js";import"./usePress-xyHgSyOb.js";import"./textSelection-BGB4qkFx.js";import"./useControlledState-jAypMb1J.js";import"./Link-BN5Kjfqr.js";import"./useLink-BaOJ9536.js";import"./useHover-DY71O5fu.js";import"./useLocalizedStringFormatter-D4FP866s.js";import"./Button-sbBGmnmI.js";import"./Label-DnWFUGRq.js";import"./useLabel-D2bgC4WL.js";import"./useLabels-B56D7iEC.js";import"./number-DaBBEI3G.js";import"./useButton-D-o1B8BP.js";import"./Menu-DipqE_jW.js";import"./Autocomplete-uv9m1sjD.js";import"./useLoadMoreSentinel-B-O1AoT_.js";import"./Input-D0UvTU4i.js";import"./ListBox-DJ60Pl-j.js";import"./SelectionIndicator-1TZ9CaNM.js";import"./Text-bku0U2bK.js";import"./useListState-Apgpvf1t.js";import"./Dialog-Ddi-OWbR.js";import"./Heading-yjxzq3ZQ.js";import"./useOverlayTriggerState-DIviif5U.js";import"./VisuallyHidden-D3gx7yP_.js";import"./animation-09Y9if9e.js";import"./SearchField-BvGEbzr8.js";import"./FieldError-B7JrKZ0n.js";import"./Form-Df2AOvc3.js";import"./useFormValidation-DblS4Mrk.js";import"./useTextField-BvEugBmY.js";import"./useField-CFTC5ENB.js";import"./useFormReset-CxoX1L-x.js";import"./Virtualizer-C8zoWeH9.js";import"./useFilter-CAGrdD29.js";import"./getNodeText-D2onsDvd.js";import"./BUIRoutingProvider-CJx54beD.js";import"./Link-C7waHMpU.js";import"./Tooltip-Bo0A-Q9t.js";import"./useTooltipTriggerState-DJfBX-r4.js";import"./VisuallyHidden-CfOOhleA.js";import"./Tabs-CV1MroPB.js";import"./useHasTabbableChild-C91sPWNQ.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
